import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type BonusCompletionDoc, type UserDoc } from '@/db'
import { activeDateFor, addDays, isWithinWindow, streakFromDates, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'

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
  /** Days in a row with at least one main task ticked. */
  streak: number
  /** Consecutive-day streak per task id. */
  streaks: Record<string, number>
  todayPoints: number
  rajipo: number
  longestStreak: number
  /** The 7 days ending on `date`: how many (currently active) main tasks were done each day. */
  week: { date: string; done: number }[]
  /** The day before, which can still be filled in to save a streak. */
  previous: { date: string; done: string[]; points: number; available: string[] }
}

/** Pass `knownTz` when the user doc is already loaded, to save a read. */
export async function getTracker(actor: Actor, knownTz?: string): Promise<TrackerState> {
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const tz = knownTz ?? (await getTimezone(actor))
  const date = activeDateFor(tz)
  const calendarToday = activeDateFor(tz, new Date(Date.now() + 6 * 3600_000)) // local calendar date
  const [acts, allActs] = await Promise.all([listActivities(date), listActivities(date, { includeInactive: true })])
  const since = addDays(date, -400)
  const prevDate = addDays(date, -1)

  const [historySnap, oneTimeSnap, userSnap] = await Promise.all([
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', since).get(),
    userRef.collection(SUBCOL.bonusTaskCompletions).get(),
    userRef.get(),
  ])
  const me = userSnap.data() as UserDoc | undefined

  const allMainIds = new Set(allActs.filter((a) => a.kind === 'main').map((a) => a.id))
  const activeMainIds = new Set(acts.filter((a) => a.kind === 'main').map((a) => a.id))

  // byActivity[id] = every date that activity was ticked, from the per-day docs.
  const byActivity = new Map<string, string[]>()
  let todayPoints = 0
  const mainDoneDates: string[] = []
  for (const doc of historySnap.docs) {
    const dayLog = doc.data() as ActivityLogDoc
    let hasMain = false
    for (const id of Object.keys(dayLog.activities)) {
      if (!byActivity.has(id)) byActivity.set(id, [])
      byActivity.get(id)!.push(dayLog.date)
      if (allMainIds.has(id)) hasMain = true
    }
    if (dayLog.date === date) todayPoints = dayLog.totalPoints
    if (hasMain) mainDoneDates.push(dayLog.date)
  }
  const oneTimeDone = new Set(oneTimeSnap.docs.map((d) => d.id))
  const done = acts.filter((a) => (a.oneTime ? oneTimeDone.has(a.id) : byActivity.get(a.id)?.includes(date))).map((a) => a.id)
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6)
    let n = 0
    for (const id of activeMainIds) if (byActivity.get(id)?.includes(d)) n++
    return { date: d, done: n }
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
    streak: streakFromDates(mainDoneDates, date),
    longestStreak: me?.longestStreak ?? 0,
    week,
    previous: {
      date: prevDate,
      done: acts.filter((a) => !a.oneTime && byActivity.get(a.id)?.includes(prevDate)).map((a) => a.id),
      points: historySnap.docs.find((d) => d.id === prevDate)?.data()?.totalPoints ?? 0,
      available: acts.filter((a) => !a.oneTime && isWithinWindow(prevDate, a.startDate, a.endDate)).map((a) => a.id),
    },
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
export type Day = 'today' | 'previous'

export async function setActivity(
  actor: Actor,
  activityId: string,
  done: boolean,
  day: Day = 'today',
  knownTz?: string,
): Promise<{ todayPoints: number; rajipo: number; streak: number }> {
  const active = knownTz ? activeDateFor(knownTz) : await activeDate(actor)
  const date = day === 'previous' ? addDays(active, -1) : active

  const db = adminDb()
  const actSnap = await db.collection(COL.activities).doc(activityId).get()
  const act = actSnap.data() as ActivityDoc | undefined
  if (!act || !act.active || !isWithinWindow(date, act.startDate, act.endDate)) throw new TrackerError('This task isn’t available today')
  if (act.oneTime && day === 'previous') throw new TrackerError('One-time tasks can only be ticked on the day')

  const userRef = db.collection(COL.users).doc(actor.id)
  const dayRef = userRef.collection(SUBCOL.activityLogs).doc(date)
  const bonusRef = userRef.collection(SUBCOL.bonusTaskCompletions).doc(activityId)
  const nowIso = new Date().toISOString()

  // 1. Apply the tick to the day doc (and the one-time completion marker).
  const { delta, isNewDay } = await db.runTransaction(async (tx) => {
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
    if (delta !== 0) {
      const totalPoints = Object.values(activities).reduce((n, a) => n + a.points, 0)
      tx.set(dayRef, { date, kshetra: actor.kshetra, activities, totalPoints })
    }
    return { delta, isNewDay: !daySnap.exists }
  })
  // A day only counts once toward the denormalized leaderboard counters (below),
  // the first time anything is ever logged against it — never on later edits.
  const dayCountDelta = delta !== 0 && isNewDay ? 1 : 0

  const daySnapAfter = await dayRef.get()
  const todayPoints = (daySnapAfter.data() as ActivityLogDoc | undefined)?.totalPoints ?? 0

  // 2. Recompute streak/perfect-day (main tasks only) and apply the Rajipo delta.
  let streak: number
  let rajipoAfter: number
  if (act.kind === 'main') {
    const [allMainSnap, activeMainSnap, historySnap, userSnap] = await Promise.all([
      db.collection(COL.activities).where('kind', '==', 'main').get(),
      db.collection(COL.activities).where('kind', '==', 'main').where('active', '==', true).get(),
      userRef.collection(SUBCOL.activityLogs).where('date', '>=', addDays(active, -400)).get(),
      userRef.get(),
    ])
    const allMainIds = new Set(allMainSnap.docs.map((d) => d.id))
    const activeMainIds = new Set(activeMainSnap.docs.map((d) => d.id))
    const mainDoneDates = historySnap.docs
      .filter((d) => Object.keys((d.data() as ActivityLogDoc).activities).some((id) => allMainIds.has(id)))
      .map((d) => d.id) // doc id is the date key
    streak = streakFromDates(mainDoneDates, active)
    const lastSubmittedDate = mainDoneDates.sort().at(-1) ?? null
    const me = userSnap.data() as UserDoc
    const longestStreak = Math.max(me.longestStreak, streak)

    const dayActs = (daySnapAfter.data() as ActivityLogDoc | undefined)?.activities ?? {}
    const mainDone = Object.keys(dayActs).filter((id) => activeMainIds.has(id)).length
    const perfectRef = userRef.collection(SUBCOL.perfectDays).doc(date)
    const wasPerfect = (await perfectRef.get()).exists
    const isPerfect = activeMainIds.size > 0 && mainDone >= activeMainIds.size
    if (isPerfect) await perfectRef.set({ date, createdAt: nowIso })
    else if (wasPerfect) await perfectRef.delete()
    const perfectCountDelta = (isPerfect ? 1 : 0) - (wasPerfect ? 1 : 0)

    await userRef.update({
      rajipo: FieldValue.increment(delta),
      streak,
      longestStreak,
      lastSubmittedDate,
      daysLoggedCount: FieldValue.increment(dayCountDelta),
      perfectDaysCount: FieldValue.increment(perfectCountDelta),
      ...rajipoPeriodPatch(me, date, delta, dayCountDelta, perfectCountDelta),
    })
    rajipoAfter = me.rajipo + delta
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

  return { todayPoints, rajipo: rajipoAfter, streak }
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
  await adminDb().collection(COL.users).doc(actor.id).update({ timezone: tz })
}

/** Dismiss the one-time notice that a Kshetra admin can see your daily logs. */
export async function acknowledgeLogsNotice(actor: Actor): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ sawLogsNotice: true })
}

/** Dismiss the one-time explainer for Rajipo, streak, and the gold seal. */
export async function acknowledgeFirstTimeGuide(actor: Actor): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ sawFirstTimeGuide: true })
}
