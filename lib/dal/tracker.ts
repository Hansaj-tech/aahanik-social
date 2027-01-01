import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type BonusCompletionDoc, type PerfectDayDoc, type UserDoc } from '@/db'
import { activeDateFor, addDays, isWithinWindow, localDateFor, streakFromDates, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { getConfig } from '@/lib/dal/config'
import { BACKFILL_DAYS } from '@/lib/constants'

export type Activity = ActivityDoc

export class TrackerError extends Error {
  name = 'TrackerError'
}

/** Tasks shown on a given day: active, and inside their date window. `includeInactive`
 * also drops the window filter, returning every activity that has ever existed —
 * used for historical lookups (streaks), where a since-deactivated task's past
 * ticks must still count. */
export async function listActivities(date: string, opts: { includeInactive?: boolean } = {}): Promise<Activity[]> {
  let q = adminDb().collection(COL.activities).orderBy('order').orderBy('name') as FirebaseFirestore.Query
  if (!opts.includeInactive) q = q.where('active', '==', true)
  const snap = await q.get()
  const rows = snap.docs.map((d) => d.data() as Activity)
  return opts.includeInactive ? rows : rows.filter((a) => isWithinWindow(date, a.startDate, a.endDate))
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
  /** Days in a row with every active main task ticked. */
  streak: number
  /** Consecutive-day streak per task id. */
  streaks: Record<string, number>
  todayPoints: number
  rajipo: number
  longestStreak: number
  /** The 7 days ending on `date`: how many (currently active) main tasks were done each day,
   * and whether it was an actual recorded 100% day (from perfectDays, not re-derived). */
  week: { date: string; done: number; full: boolean }[]
  /** The BACKFILL_DAYS days before `date` (most recent first), which can still be filled in to save a streak. */
  pastDays: { date: string; done: string[]; points: number; available: string[] }[]
}

/** Pass `knownTz` and `knownUser` when the user doc is already loaded (every page
 * render has it from requireUserPage/getSession already) — skips a second,
 * otherwise-redundant read of the same document on every call. */
export async function getTracker(actor: Actor, knownTz?: string, knownUser?: Pick<UserDoc, 'rajipo' | 'longestStreak'>): Promise<TrackerState> {
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const tz = knownTz ?? (await getTimezone(actor))
  const date = activeDateFor(tz)
  // The literal local calendar date, with no DAY_START_HOUR grace — so "isYesterday"
  // below means "the active day is still the grace-period's previous day", never a
  // false positive from `now` sitting late at night (close to tomorrow in UTC math).
  const calendarToday = localDateFor(tz)
  const since = addDays(date, -400)

  // listActivities and the user-scoped reads don't depend on each other — run them
  // together rather than waiting on the activities query before starting the rest.
  const [acts, historySnap, oneTimeSnap, perfectSnap, userSnap] = await Promise.all([
    listActivities(date),
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', since).get(),
    userRef.collection(SUBCOL.bonusTaskCompletions).get(),
    userRef.collection(SUBCOL.perfectDays).where('date', '>=', since).get(),
    knownUser ? Promise.resolve(null) : userRef.get(),
  ])
  const me = knownUser ?? ((userSnap?.data() as UserDoc | undefined) ?? undefined)

  const activeMainIds = new Set(acts.filter((a) => a.kind === 'main').map((a) => a.id))

  // byActivity[id] = every date that activity was ticked, from the per-day docs.
  const byActivity = new Map<string, string[]>()
  let todayPoints = 0
  for (const doc of historySnap.docs) {
    const dayLog = doc.data() as ActivityLogDoc
    for (const id of Object.keys(dayLog.activities)) {
      if (!byActivity.has(id)) byActivity.set(id, [])
      byActivity.get(id)!.push(dayLog.date)
    }
    if (dayLog.date === date) todayPoints = dayLog.totalPoints
  }
  const perfectDates = perfectSnap.docs.map((d) => d.id) // doc id is the date key
  const perfectDateSet = new Set(perfectDates)
  const oneTimeDone = new Set(oneTimeSnap.docs.map((d) => d.id))
  const done = acts.filter((a) => (a.oneTime ? oneTimeDone.has(a.id) : byActivity.get(a.id)?.includes(date))).map((a) => a.id)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6)
    let n = 0
    for (const id of activeMainIds) if (byActivity.get(id)?.includes(d)) n++
    // "full" comes from the actual persisted perfectDays record (set in setActivity against
    // that day's own active main tasks), not from re-comparing n against today's CURRENT
    // active-task count — a task added or removed since would otherwise make a genuinely
    // 100% day look partial, or a genuinely partial one look like a false 100%.
    return { date: d, done: n, full: perfectDateSet.has(d) }
  })
  const streaks: Record<string, number> = {}
  for (const a of acts) if (!a.oneTime) streaks[a.id] = streakFromDates(byActivity.get(a.id) ?? [], date)

  return {
    date,
    isYesterday: date !== calendarToday,
    hour: Number(new Intl.DateTimeFormat('en-US', { timeZone: tz, hour: 'numeric', hourCycle: 'h23' }).format(new Date())),
    activities: acts,
    done,
    streaks,
    todayPoints,
    rajipo: me?.rajipo ?? 0,
    // From history, not the saved field, so a broken streak shows as 0 straight away.
    streak: streakFromDates(perfectDates, date),
    longestStreak: me?.longestStreak ?? 0,
    week,
    pastDays: Array.from({ length: BACKFILL_DAYS }, (_, i) => {
      const d = addDays(date, -(i + 1))
      return {
        date: d,
        done: acts.filter((a) => !a.oneTime && byActivity.get(a.id)?.includes(d)).map((a) => a.id),
        points: historySnap.docs.find((doc) => doc.id === d)?.data()?.totalPoints ?? 0,
        available: acts.filter((a) => !a.oneTime && isWithinWindow(d, a.startDate, a.endDate)).map((a) => a.id),
      }
    }),
  }
}

/**
 * Tick or untick a task for the active day (decided here, from the user's
 * timezone). Rajipo changes by exactly the points recorded, and the main
 * streak is recomputed from history (never incremented), so unticking or an
 * admin editing the task list can't leave it wrong.
 *
 * Two Firestore transactions, not one: the first atomically applies the tick
 * to that day's log doc (so a double-tap can't double-count); the second
 * recomputes the user doc's rajipo/streak/longest-streak and the day's
 * "perfect day" status from the result. There's a small staleness window
 * between them (two different main tasks ticked at the exact same instant
 * could race on the streak recompute) — acceptable here since the UI
 * disables the control mid-request and a later tick self-corrects it.
 */
export async function setActivity(
  actor: Actor,
  activityId: string,
  done: boolean,
  /** 0 = today, 1..BACKFILL_DAYS = that many days back. */
  daysAgo: number = 0,
  knownTz?: string,
): Promise<{ todayPoints: number; rajipo: number; streak: number }> {
  if (!Number.isInteger(daysAgo) || daysAgo < 0 || daysAgo > BACKFILL_DAYS) throw new TrackerError('Invalid day')
  const active = knownTz ? activeDateFor(knownTz) : await activeDate(actor)
  const date = addDays(active, -daysAgo)

  const db = adminDb()
  const actSnap = await db.collection(COL.activities).doc(activityId).get()
  const act = actSnap.data() as ActivityDoc | undefined
  if (!act || !act.active || !isWithinWindow(date, act.startDate, act.endDate)) throw new TrackerError('This task isn’t available today')
  if (act.oneTime && daysAgo !== 0) throw new TrackerError('One-time tasks can only be ticked on the day')

  const userRef = db.collection(COL.users).doc(actor.id)
  const dayRef = userRef.collection(SUBCOL.activityLogs).doc(date)
  const bonusRef = userRef.collection(SUBCOL.bonusTaskCompletions).doc(activityId)
  const nowIso = new Date().toISOString()

  // 1. Apply the tick to the day doc (and the one-time completion marker). The
  // transaction already computes the day's final activities/totalPoints — returning
  // them here saves a second, separate read-after-write of the same document below.
  const { delta, isNewDay, activities: dayActivities, totalPoints: dayTotalPoints } = await db.runTransaction(async (tx) => {
    const [daySnap, bonusSnap] = await Promise.all([tx.get(dayRef), act.oneTime ? tx.get(bonusRef) : Promise.resolve(null)])
    const dayDoc = daySnap.data() as ActivityLogDoc | undefined
    const activities = { ...(dayDoc?.activities ?? {}) }
    const already = act.oneTime ? bonusSnap!.exists : !!activities[activityId]
    let delta = 0
    if (done && !already) {
      delta = act.points
      activities[activityId] = { points: act.points, createdAt: nowIso }
      if (act.oneTime) tx.set(bonusRef, { activityId, points: act.points, createdAt: nowIso, date })
    } else if (!done && already) {
      delta = -((act.oneTime ? (bonusSnap!.data() as BonusCompletionDoc) : activities[activityId]).points)
      delete activities[activityId]
      if (act.oneTime) tx.delete(bonusRef)
    }
    const totalPoints = Object.values(activities).reduce((n, a) => n + a.points, 0)
    if (delta !== 0) tx.set(dayRef, { date, kshetra: actor.kshetra, activities, totalPoints })
    return { delta, isNewDay: !daySnap.exists, activities, totalPoints }
  })
  // A day only counts once toward the denormalized leaderboard counters (below),
  // the first time anything is ever logged against it — never on later edits.
  const dayCountDelta = delta !== 0 && isNewDay ? 1 : 0

  const todayPoints = dayTotalPoints

  // 2. Recompute streak/perfect-day (main tasks only) and apply the Rajipo delta.
  let streak: number
  let rajipoAfter: number
  let bonusDelta = 0
  if (act.kind === 'main') {
    // getConfig() used to be fetched separately, later, only on the branches that need a bonus
    // value — an extra sequential round trip on the single hottest path (the tick that completes
    // a perfect day). Batched in here instead: one more doc in an already-parallel read costs
    // nothing, since wall time is bounded by the slowest of the batch, not their sum.
    const [activeMainSnap, perfectDocSnap, userSnap, cfg] = await Promise.all([
      db.collection(COL.activities).where('kind', '==', 'main').where('active', '==', true).get(),
      userRef.collection(SUBCOL.perfectDays).doc(date).get(),
      userRef.get(),
      getConfig(),
    ])
    const activeMainIds = new Set(activeMainSnap.docs.map((d) => d.id))
    const me = userSnap.data() as UserDoc

    const dayActs = dayActivities
    const mainDone = Object.keys(dayActs).filter((id) => activeMainIds.has(id)).length
    const perfectRef = userRef.collection(SUBCOL.perfectDays).doc(date)
    const wasPerfect = perfectDocSnap.exists
    const isPerfect = activeMainIds.size > 0 && mainDone >= activeMainIds.size

    let lastSubmittedDate: string | null
    let longestStreak: number

    // The main streak is consecutive perfect days (every active main task done) — not just any main task.
    if (isPerfect === wasPerfect) {
      // Today's perfection didn't change (e.g. re-ticking an already-done task) — nothing to recompute.
      streak = me.streak
      lastSubmittedDate = me.lastSubmittedDate
      longestStreak = me.longestStreak
    } else if (isPerfect && daysAgo === 0) {
      // Common path: the tick that completes today. O(1) off stored fields — no range scan needed,
      // since "yesterday was perfect" plus the existing streak fully determines the new one.
      const bonus = cfg.perfectDayBonus ?? 0
      await perfectRef.set({ date, createdAt: nowIso, bonusPoints: bonus })
      bonusDelta = bonus
      const yesterdayWasPerfect = me.lastSubmittedDate === addDays(date, -1)
      streak = yesterdayWasPerfect ? me.streak + 1 : 1
      lastSubmittedDate = date
      longestStreak = Math.max(me.longestStreak, streak)
    } else {
      // Rarer paths that can ripple outside today — editing a past day, or unticking to break a
      // perfect day — fall back to a full recompute over the perfect-days history.
      if (isPerfect) {
        const bonus = cfg.perfectDayBonus ?? 0
        await perfectRef.set({ date, createdAt: nowIso, bonusPoints: bonus })
        bonusDelta = bonus
      } else {
        bonusDelta = -((perfectDocSnap.data() as PerfectDayDoc | undefined)?.bonusPoints ?? 0)
        await perfectRef.delete()
      }
      const perfectSnap = await userRef.collection(SUBCOL.perfectDays).where('date', '>=', addDays(active, -400)).get()
      const perfectDates = new Set(perfectSnap.docs.map((d) => d.id)) // doc id is the date key
      if (isPerfect) perfectDates.add(date)
      else perfectDates.delete(date)
      streak = streakFromDates(perfectDates, active)
      lastSubmittedDate = [...perfectDates].sort().at(-1) ?? null
      longestStreak = Math.max(me.longestStreak, streak)
    }
    const perfectCountDelta = (isPerfect ? 1 : 0) - (wasPerfect ? 1 : 0)

    // Two independent documents — used to go one after the other, doubling this tail's
    // round-trip latency on every perfect-day completion. Fire together instead.
    await Promise.all([
      bonusDelta !== 0 ? dayRef.update({ totalPoints: FieldValue.increment(bonusDelta) }) : null,
      userRef.update({
        rajipo: FieldValue.increment(delta + bonusDelta),
        streak,
        longestStreak,
        lastSubmittedDate,
        daysLoggedCount: FieldValue.increment(dayCountDelta),
        perfectDaysCount: FieldValue.increment(perfectCountDelta),
        ...rajipoPeriodPatch(me, date, delta + bonusDelta, dayCountDelta, perfectCountDelta),
      }),
    ])
    rajipoAfter = me.rajipo + delta + bonusDelta
  } else {
    const userSnap = await userRef.get()
    const me = userSnap.data() as UserDoc
    streak = me.streak
    await userRef.update({
      rajipo: FieldValue.increment(delta),
      daysLoggedCount: FieldValue.increment(dayCountDelta),
      ...rajipoPeriodPatch(me, date, delta, dayCountDelta),
    })
    rajipoAfter = me.rajipo + delta
  }

  return { todayPoints: todayPoints + bonusDelta, rajipo: rajipoAfter, streak }
}

/** Lazily reset the denormalized monthly/weekly leaderboard totals when stale, then apply delta. */
function rajipoPeriodPatch(me: UserDoc, date: string, delta: number, dayCountDelta = 0, perfectCountDelta = 0) {
  const mk = monthKey(date)
  const wk = weekKey(date)
  const sameMonth = me.monthlyRajipoMonth === mk
  return {
    monthlyRajipo: (sameMonth ? me.monthlyRajipo : 0) + delta,
    monthlyDaysLoggedCount: (sameMonth ? me.monthlyDaysLoggedCount : 0) + dayCountDelta,
    monthlyPerfectDaysCount: (sameMonth ? me.monthlyPerfectDaysCount : 0) + perfectCountDelta,
    monthlyRajipoMonth: mk,
    weeklyRajipo: (me.weeklyRajipoWeek === wk ? me.weeklyRajipo : 0) + delta,
    weeklyRajipoWeek: wk,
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
