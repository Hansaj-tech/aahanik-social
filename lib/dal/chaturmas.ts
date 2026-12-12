import 'server-only'
import { and, asc, eq, sql } from 'drizzle-orm'
import { db, schema } from '@/db'
import { isAppAdmin, isPlausibleToday, type Actor } from '@/lib/policy'
import {
  getChaturmasDayNumber,
  type ChaturmasReading,
  type ChaturmasSeasonConfig,
  type ChaturmasText,
} from '@/lib/chaturmas'

const { chaturmasConfig, chaturmasTexts, chaturmasReadings, chaturmasProgress, chaturmasFeedback, dailyLogs } = schema

function parseDate(d: string): Date {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day)
}

export async function getSeasonConfig(): Promise<ChaturmasSeasonConfig | null> {
  const [c] = await db.select().from(chaturmasConfig).where(eq(chaturmasConfig.id, 'current')).limit(1)
  if (!c) return null
  return { year: c.year, startDate: parseDate(c.startDate), endDate: parseDate(c.endDate), totalDays: c.totalDays }
}

export async function getTexts(): Promise<ChaturmasText[]> {
  return db.select().from(chaturmasTexts).orderBy(asc(chaturmasTexts.order))
}

export async function getReading(textId: string, day: number): Promise<ChaturmasReading | null> {
  const [r] = await db
    .select()
    .from(chaturmasReadings)
    .where(and(eq(chaturmasReadings.textId, textId), eq(chaturmasReadings.day, day)))
    .limit(1)
  if (!r) return null
  return {
    day: r.day,
    textId: r.textId,
    unitLabel: r.unitLabel,
    original: r.original,
    keyTeaching: r.keyTeaching,
    memorablePassage: r.memorablePassage,
    storyCard: r.storyCard,
  }
}

export async function getProgress(actor: Actor, textId: string): Promise<number[]> {
  const [p] = await db
    .select({ completedDays: chaturmasProgress.completedDays })
    .from(chaturmasProgress)
    .where(and(eq(chaturmasProgress.userId, actor.id), eq(chaturmasProgress.textId, textId)))
    .limit(1)
  return p?.completedDays ?? []
}

/**
 * Mark a day's reading as read. If it is today's reading and the text maps to
 * a daily task, tick that task too (unless today is already submitted).
 */
export async function markRead(actor: Actor, textId: string, day: number, dateKey: string): Promise<void> {
  if (!isPlausibleToday(dateKey)) throw new Error('That date is not today')
  const config = await getSeasonConfig()
  if (!config) throw new Error('Chaturmas is not configured')
  const currentDay = getChaturmasDayNumber(parseDate(dateKey), config)
  if (!currentDay || day < 1 || day > currentDay) throw new Error('That reading is not available yet')
  const [text] = await db.select().from(chaturmasTexts).where(eq(chaturmasTexts.id, textId)).limit(1)
  if (!text) throw new Error('Unknown text')

  await db.transaction(async (tx) => {
    await tx
      .insert(chaturmasProgress)
      .values({ userId: actor.id, textId, completedDays: [day], lastReadDay: day })
      .onConflictDoUpdate({
        target: [chaturmasProgress.userId, chaturmasProgress.textId],
        set: {
          completedDays: sql`(select array_agg(distinct d order by d) from unnest(${chaturmasProgress.completedDays} || ${day}::int) d)`,
          lastReadDay: day,
          updatedAt: sql`now()`,
        },
      })

    if (day === currentDay) {
      const readings = JSON.stringify({ [textId]: true })
      const tasks = text.taskListMatch ? JSON.stringify({ [text.taskListMatch]: true }) : '{}'
      await tx
        .insert(dailyLogs)
        .values({
          userId: actor.id,
          date: dateKey,
          tasks: text.taskListMatch ? { [text.taskListMatch]: true } : {},
          chaturmasReadings: { [textId]: true },
        })
        .onConflictDoUpdate({
          target: [dailyLogs.userId, dailyLogs.date],
          set: {
            chaturmasReadings: sql`${dailyLogs.chaturmasReadings} || ${readings}::jsonb`,
            tasks: sql`case when ${dailyLogs.submitted} then ${dailyLogs.tasks} else ${dailyLogs.tasks} || ${tasks}::jsonb end`,
            updatedAt: sql`now()`,
          },
        })
    }
  })
}

export async function addFeedback(actor: Actor, day: number, dateKey: string, note: string): Promise<void> {
  if (!isPlausibleToday(dateKey)) throw new Error('That date is not today')
  await db.insert(chaturmasFeedback).values({ userId: actor.id, day, date: dateKey, note })
}

// ---------- Admin ----------

export async function saveReading(actor: Actor, reading: ChaturmasReading): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const values = { ...reading, updatedBy: actor.id, updatedAt: new Date() }
  await db
    .insert(chaturmasReadings)
    .values(values)
    .onConflictDoUpdate({ target: [chaturmasReadings.textId, chaturmasReadings.day], set: values })
}

export async function seed(
  actor: Actor,
  data: {
    config: { year: number; startDate: string; endDate: string; totalDays: number }
    texts: Array<ChaturmasText & { readings: ChaturmasReading[] }>
  },
): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.transaction(async (tx) => {
    await tx
      .insert(chaturmasConfig)
      .values({ id: 'current', ...data.config })
      .onConflictDoUpdate({ target: chaturmasConfig.id, set: data.config })
    for (const { readings, ...text } of data.texts) {
      await tx.insert(chaturmasTexts).values(text).onConflictDoUpdate({ target: chaturmasTexts.id, set: text })
      for (const r of readings) {
        await tx
          .insert(chaturmasReadings)
          .values({ ...r, updatedBy: actor.id })
          .onConflictDoNothing()
      }
    }
  })
}
