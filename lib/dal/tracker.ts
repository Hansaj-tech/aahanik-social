import 'server-only'
import { and, asc, eq, gte, sql } from 'drizzle-orm'
import { db, schema } from '@/db'
import { activeDateFor, addDays, isWithinWindow, streakFromDates, type Actor } from '@/lib/policy'

const { activities, activityLogs, perfectDays, users } = schema

export type Activity = typeof activities.$inferSelect

export class TrackerError extends Error {
  name = 'TrackerError'
}

/** Tasks shown on a given day: active, and inside their date window. */
export async function listActivities(date: string, opts: { includeInactive?: boolean } = {}): Promise<Activity[]> {
  const rows = await db
    .select()
    .from(activities)
    .where(opts.includeInactive ? undefined : eq(activities.active, true))
    .orderBy(asc(activities.order), asc(activities.name))
  return opts.includeInactive ? rows : rows.filter((a) => isWithinWindow(date, a.startDate, a.endDate))
}

async function getTimezone(actor: Actor): Promise<string> {
  const [u] = await db.select({ tz: users.timezone }).from(users).where(eq(users.id, actor.id)).limit(1)
  return u?.tz ?? 'Asia/Kolkata'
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
  /** The 7 days ending on `date`: how many main tasks were done each day. */
  week: { date: string; done: number }[]
  /** The day before, which can still be filled in to save a streak. */
  previous: { date: string; done: string[]; points: number; available: string[] }
}

/** Pass `knownTz` when the user row is already loaded, to save a query. */
export async function getTracker(actor: Actor, knownTz?: string): Promise<TrackerState> {
  const tz = knownTz ?? (await getTimezone(actor))
  const date = activeDateFor(tz)
  const calendarToday = activeDateFor(tz, new Date(Date.now() + 6 * 3600_000)) // local calendar date
  const acts = await listActivities(date)
  const since = addDays(date, -400)
  const prevDate = addDays(date, -1)

  const [history, oneTime, me] = await Promise.all([
    db
      .select({ activityId: activityLogs.activityId, date: activityLogs.date, points: activityLogs.points, kind: activities.kind })
      .from(activityLogs)
      .innerJoin(activities, eq(activities.id, activityLogs.activityId))
      .where(and(eq(activityLogs.userId, actor.id), gte(activityLogs.date, since))),
    db
      .select({ activityId: activityLogs.activityId })
      .from(activityLogs)
      .innerJoin(activities, eq(activities.id, activityLogs.activityId))
      .where(and(eq(activityLogs.userId, actor.id), eq(activities.oneTime, true))),
    db
      .select({ rajipo: users.rajipo, longestStreak: users.longestStreak })
      .from(users)
      .where(eq(users.id, actor.id))
      .limit(1),
  ])

  const byActivity = new Map<string, string[]>()
  let todayPoints = 0
  for (const h of history) {
    if (!byActivity.has(h.activityId)) byActivity.set(h.activityId, [])
    byActivity.get(h.activityId)!.push(h.date)
    if (h.date === date) todayPoints += h.points
  }
  const oneTimeDone = new Set(oneTime.map((o) => o.activityId))
  const done = acts.filter((a) => (a.oneTime ? oneTimeDone.has(a.id) : byActivity.get(a.id)?.includes(date))).map((a) => a.id)
  const mainIds = new Set(acts.filter((a) => a.kind === 'main').map((a) => a.id))
  const week = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(date, i - 6)
    let n = 0
    for (const h of history) if (h.date === d && mainIds.has(h.activityId)) n++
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
    rajipo: me[0]?.rajipo ?? 0,
    // From history, not the saved column, so a broken streak shows as 0 straight away.
    streak: streakFromDates(history.filter((h) => h.kind === 'main').map((h) => h.date), date),
    longestStreak: me[0]?.longestStreak ?? 0,
    week,
    previous: {
      date: prevDate,
      done: acts.filter((a) => !a.oneTime && byActivity.get(a.id)?.includes(prevDate)).map((a) => a.id),
      points: history.filter((h) => h.date === prevDate).reduce((n, h) => n + h.points, 0),
      available: acts.filter((a) => !a.oneTime && isWithinWindow(prevDate, a.startDate, a.endDate)).map((a) => a.id),
    },
  }
}

/**
 * Tick or untick a task for the active day (decided here, from the user's
 * timezone). Rajipo changes by exactly the points recorded on the row, and the
 * main streak is recomputed from history (never incremented), so unticking or
 * an admin editing the task list can't leave it wrong.
 *
 * Four statements inside one transaction; the user row is locked so fast
 * repeated taps serialize.
 */
export type Day = 'today' | 'previous'

export async function setActivity(
  actor: Actor,
  activityId: string,
  done: boolean,
  day: Day = 'today',
  knownTz?: string,
): Promise<{ todayPoints: number; rajipo: number; streak: number }> {
  // Only the active day, or the one before it (to fill in a forgotten day), can change.
  const active = knownTz ? activeDateFor(knownTz) : await activeDate(actor)
  const date = day === 'previous' ? addDays(active, -1) : active
  return db.transaction(async (tx) => {
    // 1. Load the task and lock the user row in one round trip.
    const [act] = await tx
      .select({
        id: activities.id,
        kind: activities.kind,
        points: activities.points,
        active: activities.active,
        oneTime: activities.oneTime,
        startDate: activities.startDate,
        endDate: activities.endDate,
      })
      .from(activities)
      .innerJoin(users, eq(users.id, actor.id))
      .where(eq(activities.id, activityId))
      .for('update', { of: users })
    if (!act || !act.active || !isWithinWindow(date, act.startDate, act.endDate)) throw new TrackerError('This task isn’t available today')
    if (act.oneTime && day === 'previous') throw new TrackerError('One-time tasks can only be ticked on the day')

    // 2. Add or remove the tick.
    let delta = 0
    if (done) {
      const inserted = act.oneTime
        ? await tx.execute<{ points: number }>(sql`
            insert into ${activityLogs} (user_id, date, activity_id, points)
            select ${actor.id}, ${date}, ${act.id}, ${act.points}
            where not exists (select 1 from ${activityLogs} where user_id = ${actor.id} and activity_id = ${act.id})
            on conflict do nothing
            returning points`)
        : {
            rows: await tx
              .insert(activityLogs)
              .values({ userId: actor.id, date, activityId: act.id, points: act.points })
              .onConflictDoNothing()
              .returning({ points: activityLogs.points }),
          }
      delta = inserted.rows[0]?.points ?? 0
    } else {
      const removed = await tx
        .delete(activityLogs)
        .where(and(eq(activityLogs.userId, actor.id), eq(activityLogs.activityId, act.id), act.oneTime ? undefined : eq(activityLogs.date, date)))
        .returning({ points: activityLogs.points })
      delta = -removed.reduce((n, r) => n + r.points, 0)
    }

    // 3. Today's points, plus (for main tasks) every day with at least one main task ticked,
    //    and whether *this* day now has every currently-active main task done.
    const { rows } = await tx.execute<{ today: number; days: string[] | null; mainTotal: number | null; mainDone: number | null }>(sql`
      select
        (select coalesce(sum(points), 0)::int from ${activityLogs} where user_id = ${actor.id} and date = ${date}) as today,
        ${
          act.kind === 'main'
            ? sql`(select array_agg(distinct date::text) from ${activityLogs}
                where user_id = ${actor.id} and date >= ${addDays(date, -400)}
                  and activity_id in (select id from ${activities} where kind = 'main'))`
            : sql`null`
        } as days,
        ${
          act.kind === 'main'
            ? sql`(select count(*)::int from ${activities} where kind = 'main' and active = true)`
            : sql`null`
        } as "mainTotal",
        ${
          act.kind === 'main'
            ? sql`(select count(distinct activity_id)::int from ${activityLogs}
                where user_id = ${actor.id} and date = ${date}
                  and activity_id in (select id from ${activities} where kind = 'main'))`
            : sql`null`
        } as "mainDone"`)
    const { today, days, mainTotal, mainDone } = rows[0]

    // 3b. Keep today's "perfect day" row in sync with the live ticks. Only
    // ever written for the day being edited, so once a day is in the past it
    // stays exactly as it was last left — immune to later main-task-list edits.
    if (act.kind === 'main' && mainTotal !== null && mainDone !== null) {
      if (mainTotal > 0 && mainDone >= mainTotal) {
        await tx.insert(perfectDays).values({ userId: actor.id, date }).onConflictDoNothing()
      } else {
        await tx.delete(perfectDays).where(and(eq(perfectDays.userId, actor.id), eq(perfectDays.date, date)))
      }
    }

    // 4. Apply the Rajipo change and streak together, returning the new totals.
    const patch: Record<string, unknown> = { rajipo: sql`${users.rajipo} + ${delta}` }
    if (days !== null || act.kind === 'main') {
      const list = days ?? []
      const streak = streakFromDates(list, active)
      patch.streak = streak
      patch.lastSubmittedDate = list.sort().at(-1) ?? null
      patch.longestStreak = sql`greatest(${users.longestStreak}, ${streak})`
    }
    const [u] = await tx.update(users).set(patch).where(eq(users.id, actor.id)).returning({ rajipo: users.rajipo, streak: users.streak })
    return { todayPoints: today, rajipo: u.rajipo, streak: u.streak }
  })
}

export async function setTimezone(actor: Actor, tz: string): Promise<void> {
  await db.update(users).set({ timezone: tz }).where(eq(users.id, actor.id))
}

/** Dismiss the one-time notice that a Kshetra admin can see your daily logs. */
export async function acknowledgeLogsNotice(actor: Actor): Promise<void> {
  await db.update(users).set({ sawLogsNotice: true }).where(eq(users.id, actor.id))
}

/** Dismiss the one-time explainer for Rajipo, streak, and the gold seal. */
export async function acknowledgeFirstTimeGuide(actor: Actor): Promise<void> {
  await db.update(users).set({ sawFirstTimeGuide: true }).where(eq(users.id, actor.id))
}
