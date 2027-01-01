import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type BonusCompletionDoc, type PerfectDayDoc, type UserDoc } from '@/db'
import { activeDateFor, addDays, isWithinWindow, localDateFor, longestRun, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { getActivities, getConfig } from '@/lib/dal/config'
import { BACKFILL_DAYS } from '@/lib/constants'
import { NO_AAHANIK, type TickChange, type TickDay } from '@/lib/ticks'
import { advance, buildSummary, dayMark, isRecorded, isStale, lastRecordedDate, recordedStreak, settledStreak, taskStreak, type DayMark, type TrackerSummary } from '@/lib/tracker-summary'

export type Activity = ActivityDoc

export class TrackerError extends Error {
  name = 'TrackerError'
}

/** Tasks shown on a given day: switched on, and inside their date window. */
export async function listActivities(date: string): Promise<Activity[]> {
  return (await getActivities()).filter((a) => a.active && isWithinWindow(date, a.startDate, a.endDate))
}

async function getTimezone(actor: Actor): Promise<string> {
  const snap = await adminDb().collection(COL.users).doc(actor.id).get()
  return (snap.data() as UserDoc | undefined)?.timezone ?? 'Asia/Kolkata'
}

export async function activeDate(actor: Actor): Promise<string> {
  return activeDateFor(await getTimezone(actor))
}

export interface TrackerState {
  date: string
  isYesterday: boolean
  /** Local hour of the day (0-23), for the line of encouragement on home. */
  hour: number
  activities: Activity[]
  /** Ids ticked for this day (daily tasks) or ever (one-time tasks). */
  done: string[]
  /** Ids ticked on this very day. */
  ids: string[]
  /** Reported as "No Aahanik". */
  none: boolean
  /** Days in a row with anything recorded: any tick, or "No Aahanik". */
  streak: number
  /** The part of the streak up to two days ago, which can't change any more. */
  settled: number
  /** Consecutive-day streak per task id. */
  streaks: Record<string, number>
  todayPoints: number
  rajipo: number
  longestStreak: number
  /** The 7 days ending on `date`. "full" is an actual recorded 100% day (from perfectDays, not
   * re-derived). */
  week: { date: string; mark: DayMark }[]
  /** The BACKFILL_DAYS days before `date` (most recent first), which can still be filled in to save a streak. */
  pastDays: (TickDay & { date: string; available: string[] })[]
}

const summaryRef = (uid: string) => adminDb().collection(COL.users).doc(uid).collection(SUBCOL.summary).doc('tracker')

/** Reads someone's whole history once and returns their summary, and their longest streak. Runs inside a transaction, so a
 * tick saved at the same moment can't be missed. */
async function rebuildSummary(tx: FirebaseFirestore.Transaction, uid: string, rajipo: number, active: string): Promise<{ summary: TrackerSummary; longest: number }> {
  const userRef = adminDb().collection(COL.users).doc(uid)
  const [logs, full, oneTime] = await Promise.all([
    tx.get(userRef.collection(SUBCOL.activityLogs)),
    tx.get(userRef.collection(SUBCOL.perfectDays)),
    tx.get(userRef.collection(SUBCOL.bonusTaskCompletions)),
  ])
  const days = logs.docs.map((d) => {
    const log = d.data() as ActivityLogDoc
    return { date: d.id, ids: Object.keys(log.activities), points: log.totalPoints, none: log.none ?? false }
  })
  return {
    summary: buildSummary({ logs: days, fullDates: full.docs.map((d) => d.id), oneTime: oneTime.docs.map((d) => d.id), rajipo, active }),
    longest: longestRun(days.filter(isRecorded).map((d) => d.date)),
  }
}

/** What to change on the user document so the feed, profiles and leaderboard show the same streak. */
function streakPatch(me: UserDoc, s: TrackerSummary, active: string, longest = 0): Partial<UserDoc> {
  const streak = recordedStreak(s, active)
  const next = { streak, longestStreak: Math.max(me.longestStreak, longest, streak), lastSubmittedDate: lastRecordedDate(s) }
  return next.streak === me.streak && next.longestStreak === me.longestStreak && next.lastSubmittedDate === me.lastSubmittedDate ? {} : next
}

/** What is ticked on a day, out of the tasks on offer. One-time tasks count as done ever after. */
const doneOn = (acts: Activity[], s: TrackerSummary, date: string) => {
  const ids = new Set(s.days[date]?.ids)
  return acts.filter((a) => (a.oneTime ? s.oneTime.includes(a.id) : ids.has(a.id))).map((a) => a.id)
}

/** Pass `knownTz` and `knownUser` when the user doc is already loaded (every page
 * render has it from requireUserPage/getSession already) — skips a second,
 * otherwise-redundant read of the same document on every call. */
export async function getTracker(actor: Actor, knownTz?: string, knownUser?: Pick<UserDoc, 'rajipo' | 'longestStreak'>): Promise<TrackerState> {
  const tz = knownTz ?? (await getTimezone(actor))
  const date = activeDateFor(tz)
  // The literal local calendar date, with no DAY_START_HOUR grace — so "isYesterday"
  // below means "the active day is still the grace-period's previous day", never a
  // false positive from `now` sitting late at night (close to tomorrow in UTC math).
  const calendarToday = localDateFor(tz)
  const pastDates = Array.from({ length: BACKFILL_DAYS }, (_, i) => addDays(date, -(i + 1)))
  const userRef = adminDb().collection(COL.users).doc(actor.id)

  const [acts, summarySnap, userSnap] = await Promise.all([listActivities(date), summaryRef(actor.id).get(), knownUser ? null : userRef.get()])
  let me = knownUser ?? (userSnap?.data() as UserDoc | undefined)

  let summary = summarySnap.data() as TrackerSummary | undefined
  // First visit since summaries were added, or something was saved without one.
  if (!summary || isStale(summary, me?.rajipo ?? 0, date)) {
    summary = await adminDb().runTransaction(async (tx) => {
      const fresh = (await tx.get(userRef)).data() as UserDoc | undefined
      const built = await rebuildSummary(tx, actor.id, fresh?.rajipo ?? 0, date)
      if (fresh) {
        tx.set(summaryRef(actor.id), built.summary)
        const patch = streakPatch(fresh, built.summary, date, built.longest)
        if (Object.keys(patch).length) tx.update(userRef, patch)
        me = { ...fresh, ...patch }
      }
      return built.summary
    })
  }
  const s = summary

  // "full" is the recorded 100% day (set in applyTicks against that day's own main tasks),
  // not today's task count — a task added or removed since would otherwise make a
  // genuinely 100% day look partial, or a partial one look like a false 100%.
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6)
    return { date: d, mark: dayMark(s.days[d]) }
  })
  const streaks: Record<string, number> = {}
  for (const a of acts) if (!a.oneTime) streaks[a.id] = taskStreak(s, a.id, date)

  return {
    date,
    isYesterday: date !== calendarToday,
    hour: Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date())),
    activities: acts,
    done: doneOn(acts, s, date),
    ids: s.days[date]?.ids ?? [],
    none: s.days[date]?.none ?? false,
    streaks,
    todayPoints: s.days[date]?.points ?? 0,
    rajipo: me?.rajipo ?? 0,
    // From the days themselves, not the saved field, so a broken streak shows as 0 straight away.
    streak: recordedStreak(s, date),
    settled: settledStreak(s, date),
    longestStreak: me?.longestStreak ?? 0,
    week,
    pastDays: pastDates.map((d) => ({
      date: d,
      done: doneOn(acts.filter((a) => !a.oneTime), s, d),
      ids: s.days[d]?.ids ?? [],
      none: s.days[d]?.none ?? false,
      points: s.days[d]?.points ?? 0,
      available: acts.filter((a) => !a.oneTime && isWithinWindow(d, a.startDate, a.endDate)).map((a) => a.id),
    })),
  }
}

export type Day = 'today' | 'previous'
export interface TickResult {
  /** Where each changed day stands now, by date. */
  days: Record<string, TickDay>
  /** Task streaks, for the tasks that changed. */
  streaks: Record<string, number>
  rajipo: number
  streak: number
  /** Changes that couldn't be made, e.g. an admin has switched the task off. The rest are saved. */
  rejected: { id: string; error: string }[]
}

/**
 * Ticks and unticks tasks. Each change says which date it was made for, since it can arrive a
 * little later; only the active day and the one before it are accepted (worked out here, from
 * the user's timezone). Everything — the day, the 100% mark and its bonus, the person's totals and
 * their summary — is saved in one transaction, so a double-tap can't count twice and the
 * numbers can't disagree. Repeating a change that is already saved does nothing.
 *
 * "No Aahanik" (NO_AAHANIK) arrives the same way. It earns nothing, counts for the streak, and
 * only stands while nothing is ticked that day.
 */
export async function applyTicks(actor: Actor, changes: TickChange[], knownTz?: string): Promise<TickResult> {
  const [all, cfg, tz] = await Promise.all([getActivities(), getConfig(), knownTz ?? getTimezone(actor)])
  const active = activeDateFor(tz)
  const open = [active, ...Array.from({ length: BACKFILL_DAYS }, (_, i) => addDays(active, -(i + 1)))]
  const byId = new Map(all.map((a) => [a.id, a]))
  // The main tasks on offer that day: one that has ended, or not begun, can't be asked for.
  const mainOn = (date: string) => all.filter((a) => a.kind === 'main' && a.active && isWithinWindow(date, a.startDate, a.endDate)).map((a) => a.id)

  const rejected: TickResult['rejected'] = []
  const valid = changes.filter(({ id, date }) => {
    const act = byId.get(id)
    const error = !open.includes(date)
      ? 'It’s too late to change that day'
      : id === NO_AAHANIK
        ? null
        : !act || !act.active || !isWithinWindow(date, act.startDate, act.endDate)
          ? 'This task isn’t available today'
          : act.oneTime && date !== active
            ? 'One-time tasks can only be ticked on the day'
            : null
    if (error) rejected.push({ id, error })
    return !error && id !== NO_AAHANIK
  })

  const db = adminDb()
  const userRef = db.collection(COL.users).doc(actor.id)
  const days = [...new Set(changes.map((c) => c.date))].filter((d) => open.includes(d))
  const oneTimeIds = [...new Set(valid.filter((c) => byId.get(c.id)!.oneTime).map((c) => c.id))]
  const dayRef = (date: string) => userRef.collection(SUBCOL.activityLogs).doc(date)
  const fullRef = (date: string) => userRef.collection(SUBCOL.perfectDays).doc(date)
  const oneTimeRef = (id: string) => userRef.collection(SUBCOL.bonusTaskCompletions).doc(id)

  return db.runTransaction(async (tx) => {
    const [userSnap, summarySnap, ...rest] = await tx.getAll(userRef, summaryRef(actor.id), ...days.map(dayRef), ...days.map(fullRef), ...oneTimeIds.map(oneTimeRef))
    const me = userSnap.data() as UserDoc
    const daySnaps = rest.slice(0, days.length)
    const fullSnaps = rest.slice(days.length, days.length * 2)
    const oneTimeDone = new Map(oneTimeIds.map((id, i) => [id, rest[days.length * 2 + i].data() as BonusCompletionDoc | undefined]))

    const saved = summarySnap.data() as TrackerSummary | undefined
    const { summary: s, longest } =
      !saved || isStale(saved, me.rajipo, active) ? await rebuildSummary(tx, actor.id, me.rajipo, active) : { summary: advance(saved, active), longest: 0 }

    const nowIso = new Date().toISOString()
    const user: Partial<UserDoc> = {}
    const now = () => ({ ...me, ...user })

    days.forEach((date, i) => {
      const before = daySnaps[i].data() as ActivityLogDoc | undefined
      const activities = { ...(before?.activities ?? {}) }
      const mine = valid.filter((c) => c.date === date)
      let delta = 0
      let changed = false
      for (const { id, done } of mine) {
        const act = byId.get(id)!
        const had = act.oneTime ? oneTimeDone.get(id) : activities[id]
        if (done === !!had) continue
        changed = true
        if (done) {
          delta += act.points
          activities[id] = { points: act.points, createdAt: nowIso }
        } else {
          delta -= had!.points
          delete activities[id]
        }
        if (act.oneTime) {
          const record = done ? { activityId: id, points: act.points, createdAt: nowIso, date } : undefined
          oneTimeDone.set(id, record)
          if (record) tx.set(oneTimeRef(id), record)
          else tx.delete(oneTimeRef(id))
          s.oneTime = done ? [...s.oneTime, id] : s.oneTime.filter((x) => x !== id)
        }
      }

      // A 100% day is every main task done. Only a change to a main task can make or break one.
      const wasFull = fullSnaps[i].exists
      let bonus = (fullSnaps[i].data() as PerfectDayDoc | undefined)?.bonusPoints ?? 0
      let full = wasFull
      if (mine.some((c) => byId.get(c.id)!.kind === 'main')) {
        const mainIds = mainOn(date)
        full = mainIds.length > 0 && mainIds.every((id) => activities[id])
        if (full && !wasFull) {
          bonus = cfg.perfectDayBonus ?? 0
          delta += bonus
          tx.set(fullRef(date), { date, createdAt: nowIso, bonusPoints: bonus })
        } else if (!full && wasFull) {
          delta -= bonus
          bonus = 0
          tx.delete(fullRef(date))
        }
      }

      const ids = Object.keys(activities)
      const none = ids.length === 0 && (changes.findLast((c) => c.date === date && c.id === NO_AAHANIK)?.done ?? before?.none ?? false)
      const points = Object.values(activities).reduce((n, a) => n + a.points, 0) + bonus
      s.days = { ...s.days, [date]: { ids, points, full, none } }
      if (!changed && full === wasFull && none === (before?.none ?? false)) return
      // A day only counts once toward the leaderboard's day counters: the first time
      // anything is ticked on it, never on later edits, and not for "No Aahanik" alone.
      const wasCounted = !!before && (before.counted ?? true)
      const counted = wasCounted || ids.length > 0
      const newDay = counted && !wasCounted ? 1 : 0
      tx.set(dayRef(date), { date, kshetra: actor.kshetra, activities, totalPoints: points, none, counted } satisfies ActivityLogDoc)
      const fullDelta = (full ? 1 : 0) - (wasFull ? 1 : 0)
      Object.assign(user, {
        rajipo: now().rajipo + delta,
        daysLoggedCount: (now().daysLoggedCount ?? 0) + newDay,
        perfectDaysCount: (now().perfectDaysCount ?? 0) + fullDelta,
        ...rajipoPeriodPatch(now(), date, delta, newDay, fullDelta),
      })
    })

    Object.assign(user, streakPatch(me, s, active, longest))
    if (Object.keys(user).length) tx.update(userRef, user)
    s.rajipo = now().rajipo
    tx.set(summaryRef(actor.id), s)

    const offered = all.filter((a) => a.active && isWithinWindow(active, a.startDate, a.endDate))
    return {
      days: Object.fromEntries(days.map((date) => [date, { done: doneOn(offered, s, date), ids: s.days[date]?.ids ?? [], points: s.days[date]?.points ?? 0, none: s.days[date]?.none ?? false }])),
      streaks: Object.fromEntries(valid.map((c) => [c.id, taskStreak(s, c.id, active)])),
      rajipo: s.rajipo,
      streak: recordedStreak(s, active),
      rejected,
    }
  })
}

/** One change on its own. */
export async function setActivity(actor: Actor, activityId: string, done: boolean, day: Day = 'today', knownTz?: string): Promise<{ todayPoints: number; rajipo: number; streak: number }> {
  const tz = knownTz ?? (await getTimezone(actor))
  const active = activeDateFor(tz)
  const date = day === 'today' ? active : addDays(active, -1)
  const res = await applyTicks(actor, [{ id: activityId, done, date }], tz)
  if (res.rejected.length) throw new TrackerError(res.rejected[0].error)
  return { todayPoints: res.days[date].points, rajipo: res.rajipo, streak: res.streak }
}

/** Adds to the monthly and weekly leaderboard totals, starting again when a new month or week
 * begins. A day from a month or week that is already over (yesterday, filled in on the 1st)
 * leaves the current totals alone. */
function rajipoPeriodPatch(me: UserDoc, date: string, delta: number, dayCountDelta: number, perfectCountDelta: number): Partial<UserDoc> {
  const mk = monthKey(date)
  const wk = weekKey(date)
  const month = mk === me.monthlyRajipoMonth ? me : { monthlyRajipo: 0, monthlyDaysLoggedCount: 0, monthlyPerfectDaysCount: 0 }
  return {
    ...(mk >= (me.monthlyRajipoMonth ?? '') && {
      // Floored at 0: unticking a backfilled day must not show a negative period total.
      monthlyRajipo: Math.max(0, month.monthlyRajipo + delta),
      monthlyDaysLoggedCount: (month.monthlyDaysLoggedCount ?? 0) + dayCountDelta,
      monthlyPerfectDaysCount: (month.monthlyPerfectDaysCount ?? 0) + perfectCountDelta,
      monthlyRajipoMonth: mk,
    }),
    ...(wk >= (me.weeklyRajipoWeek ?? '') && {
      weeklyRajipo: Math.max(0, (wk === me.weeklyRajipoWeek ? me.weeklyRajipo : 0) + delta),
      weeklyRajipoWeek: wk,
    }),
  }
}

export async function setTimezone(actor: Actor, tz: string): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ timezone: tz, timezoneChangedAt: new Date().toISOString() })
}

/** Dismiss the one-time notice that a Kshetra admin can see your daily logs. */
export async function acknowledgeLogsNotice(actor: Actor): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ sawLogsNotice: true })
}

/** Marks a badge tier's celebration as shown, so it never pops up again — a ratchet,
 * since a slower tick (e.g. a retried request) could otherwise report an older index. */
export async function acknowledgeBadgeCelebration(actor: Actor, index: number): Promise<void> {
  const ref = adminDb().collection(COL.users).doc(actor.id)
  await adminDb().runTransaction(async (tx) => {
    const me = (await tx.get(ref)).data() as UserDoc
    if (index > me.lastCelebratedBadgeIndex) tx.update(ref, { lastCelebratedBadgeIndex: index })
  })
}

/** Marks this year's birthday "Year in Aahanik" celebration as shown — same ratchet as
 * acknowledgeBadgeCelebration, so it can't be shown twice even if two requests race. */
export async function acknowledgeYearInAahanik(actor: Actor, year: number): Promise<void> {
  const ref = adminDb().collection(COL.users).doc(actor.id)
  await adminDb().runTransaction(async (tx) => {
    const me = (await tx.get(ref)).data() as UserDoc
    if (year > (me.lastCelebratedBirthdayYear ?? 0)) tx.update(ref, { lastCelebratedBirthdayYear: year })
  })
}
