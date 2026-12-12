import 'server-only'
import { and, eq, sql } from 'drizzle-orm'
import { db, schema } from '@/db'
import { TASK_NAMES } from '@/lib/constants'
import { isPlausibleToday, scoreSubmission, type Actor } from '@/lib/policy'

const { dailyLogs, users } = schema

export type DailyLog = typeof dailyLogs.$inferSelect

export class DailyError extends Error {
  name = "DailyError"
}

function assertToday(date: string) {
  if (!isPlausibleToday(date)) throw new DailyError('That date is not today')
}

export async function getLog(actor: Actor, date: string): Promise<DailyLog | null> {
  const [row] = await db
    .select()
    .from(dailyLogs)
    .where(and(eq(dailyLogs.userId, actor.id), eq(dailyLogs.date, date)))
    .limit(1)
  return row ?? null
}

/** Toggle one task for today. Refused once the day is submitted. */
export async function setTask(actor: Actor, date: string, task: string, done: boolean): Promise<void> {
  assertToday(date)
  if (!(TASK_NAMES as readonly string[]).includes(task)) throw new DailyError('Unknown task')
  const patch = JSON.stringify({ [task]: done })
  await db
    .insert(dailyLogs)
    .values({ userId: actor.id, date, tasks: { [task]: done } })
    .onConflictDoUpdate({
      target: [dailyLogs.userId, dailyLogs.date],
      set: { tasks: sql`${dailyLogs.tasks} || ${patch}::jsonb`, updatedAt: sql`now()` },
      setWhere: eq(dailyLogs.submitted, false),
    })
}

/**
 * Lock the day and award points + streak, all computed here on the server in
 * one transaction (rows locked FOR UPDATE so double-submits can't double-award).
 */
export async function submitDay(actor: Actor, date: string): Promise<{ points: number; streak: number }> {
  assertToday(date)
  return db.transaction(async (tx) => {
    const [user] = await tx
      .select({ streak: users.streak, lastSubmittedDate: users.lastSubmittedDate })
      .from(users)
      .where(eq(users.id, actor.id))
      .for('update')
    const [log] = await tx
      .select()
      .from(dailyLogs)
      .where(and(eq(dailyLogs.userId, actor.id), eq(dailyLogs.date, date)))
      .for('update')
    if (!log) throw new DailyError('Complete at least one task first')
    if (log.submitted) throw new DailyError('Already submitted today')
    if (user.lastSubmittedDate && user.lastSubmittedDate >= date) throw new DailyError('A later day is already submitted')

    const { points, streak } = scoreSubmission(log.tasks, date, user)
    if (points === 0) throw new DailyError('Complete at least one task first')

    await tx
      .update(dailyLogs)
      .set({ submitted: true, submittedAt: sql`now()`, pointsAwarded: points, updatedAt: sql`now()` })
      .where(and(eq(dailyLogs.userId, actor.id), eq(dailyLogs.date, date)))
    await tx
      .update(users)
      .set({ rajipo: sql`${users.rajipo} + ${points}`, streak, lastSubmittedDate: date })
      .where(eq(users.id, actor.id))
    return { points, streak }
  })
}
