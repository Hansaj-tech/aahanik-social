import 'server-only'
import { adminDb, COL, type ActivityDoc, type AppConfigData, type AppConfigDoc } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'
import { DEFAULT_PERFECT_DAY_BONUS } from '@/lib/constants'
import { logAction } from '@/lib/dal/audit'
import { remember } from '@/lib/remember'

const CONFIG_ID = 'app'

const FEW_MINUTES = 5 * 60_000

const config = remember(FEW_MINUTES, readConfig)
/** Remembered for a few minutes. Anything that edits the settings must use getFreshConfig. */
export const getConfig = config.read
export const getFreshConfig = readConfig

const tasks = remember(FEW_MINUTES, readActivities)
/** Every task, including switched-off ones, in order. Remembered for a few minutes. */
export const getActivities = tasks.read

/** Call after changing tasks or settings. */
export function forgetSettings() {
  config.forget()
  tasks.forget()
}

export async function readActivities(): Promise<ActivityDoc[]> {
  const snap = await adminDb().collection(COL.activities).orderBy('order').orderBy('name').get()
  return snap.docs.map((d) => d.data() as ActivityDoc)
}

async function readConfig(): Promise<AppConfigData> {
  const snap = await adminDb().collection(COL.config).doc(CONFIG_ID).get()
  const data = (snap.data() as AppConfigDoc | undefined)?.data ?? {}
  return {
    ...data,
    perfectDayBonus: data.perfectDayBonus ?? DEFAULT_PERFECT_DAY_BONUS,
  }
}

/** Merges over what is saved, so the lists edited elsewhere (bonus categories, ગુણ hashtags) stay. */
export async function saveConfig(actor: Actor, input: AppConfigData): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const ref = adminDb().collection(COL.config).doc(CONFIG_ID)
  await adminDb().runTransaction(async (tx) => {
    const before = (await tx.get(ref)).data() as AppConfigDoc | undefined
    const data: AppConfigData = { ...(before?.data ?? {}), ...input }
    tx.set(ref, { data, updatedBy: actor.id, updatedAt: new Date().toISOString() })
    await logAction(tx, actor, 'save_config', CONFIG_ID, before?.data ?? null, data)
  })
  forgetSettings()
}

/** Merges in just the bonus-task category list — unlike saveConfig, never touches the
 * other Home-screen content fields, since Admin → Tasks only ever edits this one. */
export async function updateBonusCategories(actor: Actor, categories: string[]): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const ref = adminDb().collection(COL.config).doc(CONFIG_ID)
  await adminDb().runTransaction(async (tx) => {
    const before = (await tx.get(ref)).data() as AppConfigDoc | undefined
    const data: AppConfigData = { ...(before?.data ?? {}), bonusCategories: categories }
    tx.set(ref, { data, updatedBy: actor.id, updatedAt: new Date().toISOString() })
    await logAction(tx, actor, 'save_config', CONFIG_ID, before?.data ?? null, data)
  })
  forgetSettings()
}

/** Merges in just the preset ગુણ-hashtag list — like updateBonusCategories, never touches
 * the other Home-screen content fields. */
export async function updateGunHashtags(actor: Actor, hashtags: string[]): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const ref = adminDb().collection(COL.config).doc(CONFIG_ID)
  await adminDb().runTransaction(async (tx) => {
    const before = (await tx.get(ref)).data() as AppConfigDoc | undefined
    const data: AppConfigData = { ...(before?.data ?? {}), gunHashtags: hashtags }
    tx.set(ref, { data, updatedBy: actor.id, updatedAt: new Date().toISOString() })
    await logAction(tx, actor, 'save_config', CONFIG_ID, before?.data ?? null, data)
  })
  forgetSettings()
}

export type ActivityInput = {
  name: string
  group: string
  kind: 'main' | 'bonus'
  category: string | null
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
  const allSnap = await adminDb().collection(COL.activities).get()
  const max = allSnap.docs.reduce((n, d) => Math.max(n, (d.data() as ActivityDoc).order), 0)
  const id = `${base}-${Date.now().toString(36).slice(-4)}`
  const doc: ActivityDoc = { id, ...input, order: max + 1, createdAt: new Date().toISOString() }
  await adminDb().collection(COL.activities).doc(id).set(doc)
  forgetSettings()
}

export async function updateActivity(actor: Actor, id: string, input: ActivityInput): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  // Points apply to future ticks only; past logs keep the points they earned.
  const ref = adminDb().collection(COL.activities).doc(id)
  await adminDb().runTransaction(async (tx) => {
    const before = (await tx.get(ref)).data() as ActivityDoc | undefined
    tx.update(ref, { ...input })
    await logAction(tx, actor, 'update_activity', id, before ?? null, input)
  })
  forgetSettings()
}

export async function moveActivity(actor: Actor, id: string, direction: -1 | 1): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const snap = await adminDb().collection(COL.activities).orderBy('order').orderBy('name').get()
  const all = snap.docs.map((d) => d.id)
  const i = all.findIndex((a) => a === id)
  const j = i + direction
  if (i < 0 || j < 0 || j >= all.length) return
  // Renumber densely, then swap the two neighbours.
  ;[all[i], all[j]] = [all[j], all[i]]
  const batch = adminDb().batch()
  all.forEach((activityId, k) => batch.update(adminDb().collection(COL.activities).doc(activityId), { order: k + 1 }))
  await batch.commit()
  forgetSettings()
}
