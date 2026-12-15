import 'server-only'
import { eq, sql } from 'drizzle-orm'
import { db, schema, type AppConfigData } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'
import { DEFAULT_ACHIEVEMENT_STAGES } from '@/lib/constants'
import { logAction } from '@/lib/dal/audit'

const { appConfig, activities } = schema

export async function getConfig(): Promise<AppConfigData> {
  const [row] = await db.select({ data: appConfig.data }).from(appConfig).where(eq(appConfig.id, 'main')).limit(1)
  const data = row?.data ?? {}
  return { ...data, achievementStages: data.achievementStages?.length ? data.achievementStages : DEFAULT_ACHIEVEMENT_STAGES }
}

export async function saveConfig(actor: Actor, data: AppConfigData): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.transaction(async (tx) => {
    const [before] = await tx.select({ data: appConfig.data }).from(appConfig).where(eq(appConfig.id, 'main')).limit(1)
    await tx
      .insert(appConfig)
      .values({ id: 'main', data, updatedBy: actor.id })
      .onConflictDoUpdate({ target: appConfig.id, set: { data, updatedBy: actor.id, updatedAt: sql`now()` } })
    await logAction(tx, actor, 'save_config', 'main', before?.data ?? null, data)
  })
}

export type ActivityInput = {
  name: string
  group: string
  kind: 'main' | 'bonus'
  points: number
  active: boolean
  oneTime: boolean
  startDate: string | null
  endDate: string | null
  link: string | null
}

function slug(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 32)
}

export async function createActivity(actor: Actor, input: ActivityInput): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const base = slug(input.name) || 'task'
  const [{ max }] = await db.select({ max: sql<number>`coalesce(max(${activities.order}), 0)::int` }).from(activities)
  const id = `${base}-${Date.now().toString(36).slice(-4)}`
  await db.insert(activities).values({ id, ...input, order: max + 1 })
}

export async function updateActivity(actor: Actor, id: string, input: ActivityInput): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  // Points apply to future ticks only; past logs keep the points they earned.
  await db.transaction(async (tx) => {
    const [before] = await tx.select().from(activities).where(eq(activities.id, id)).limit(1)
    await tx.update(activities).set(input).where(eq(activities.id, id))
    await logAction(tx, actor, 'update_activity', id, before ?? null, input)
  })
}

export async function moveActivity(actor: Actor, id: string, direction: -1 | 1): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.transaction(async (tx) => {
    const all = await tx.select({ id: activities.id, order: activities.order }).from(activities).orderBy(activities.order, activities.name)
    const i = all.findIndex((a) => a.id === id)
    const j = i + direction
    if (i < 0 || j < 0 || j >= all.length) return
    // Renumber densely, then swap the two neighbours.
    const ordered = all.map((a) => a.id)
    ;[ordered[i], ordered[j]] = [ordered[j], ordered[i]]
    for (let k = 0; k < ordered.length; k++) {
      await tx.update(activities).set({ order: k + 1 }).where(eq(activities.id, ordered[k]))
    }
  })
}
