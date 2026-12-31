'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { createAnnouncement, deleteAnnouncement, updateAnnouncement } from '@/lib/dal/announcements'
import { adminUpdateProfile, setRole } from '@/lib/dal/users'
import { createActivity, moveActivity, saveConfig, updateActivity, updateBonusCategories, updateGunHashtags } from '@/lib/dal/config'
import { getMemberBreakdown, getMemberLogs, getKshetraReport, type LogMember, type ActivityStat, type DailyLogDay, type KshetraReportRow } from '@/lib/dal/admin-logs'
import { getMemberGuns, type GunView } from '@/lib/dal/guns'
import { ACTIVITY_GROUPS, HASHTAG_RE, KSHETRAS } from '@/lib/constants'
import { run, UserError, type Result } from '@/lib/dal/result'
import { displayName, kshetra, username, docId } from './schemas'

const announceSchema = z.object({ message: z.string().trim().min(1).max(500), kshetra: kshetra.nullable() })

export async function createAnnouncementAction(input: z.input<typeof announceSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { message, kshetra } = announceSchema.parse(input)
    await createAnnouncement(toActor(me), message, kshetra)
    revalidatePath('/', 'layout')
    return undefined
  })
}

export async function deleteAnnouncementAction(id: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await deleteAnnouncement(toActor(me), docId.parse(id))
    revalidatePath('/', 'layout')
    return undefined
  })
}

const updateAnnounceSchema = announceSchema.extend({ id: docId })

export async function updateAnnouncementAction(input: z.input<typeof updateAnnounceSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { id, message, kshetra } = updateAnnounceSchema.parse(input)
    await updateAnnouncement(toActor(me), id, message, kshetra)
    revalidatePath('/', 'layout')
    return undefined
  })
}

const roleSchema = z.object({
  username,
  role: z.enum(['member', 'kshetra_admin', 'admin']),
  // One per real Kshetra, not an arbitrary cap — there are KSHETRAS.length of them.
  adminKshetras: z.array(kshetra).max(KSHETRAS.length),
})

export async function setRoleAction(input: z.input<typeof roleSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = roleSchema.parse(input)
    if (data.role === 'kshetra_admin' && data.adminKshetras.length === 0) throw new UserError('Pick at least one Kshetra')
    const res = await setRole(toActor(me), data.username, data.role, data.adminKshetras)
    if (!res.ok) throw new UserError(res.error)
    revalidatePath('/admin')
    return undefined
  })
}

const adminProfileSchema = z.object({
  targetUsername: username,
  username,
  displayName,
  kshetra,
  bio: z.string().trim().max(280, 'Keep the bio under 280 characters').transform((s) => s || null),
})

/** An admin (any member's profile) or Kshetra admin (only within their own Kshetra) editing
 * someone else's profile from the admin member-detail view — lib/dal/users.ts's
 * adminUpdateProfile re-checks the Kshetra authorization itself; this is not a UI-only gate. */
export async function adminUpdateProfileAction(input: z.input<typeof adminProfileSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = adminProfileSchema.parse(input)
    const res = await adminUpdateProfile(toActor(me), data.targetUsername, data)
    if (!res.ok) throw new UserError(res.error)
    revalidatePath('/admin/users', 'layout')
    revalidatePath(`/u/${data.username}`)
    return undefined
  })
}

// ---------- Tasks and home-screen content ----------

const httpsUrl = z
  .string()
  .trim()
  .max(500)
  .transform((s) => (s && !/^https?:\/\//.test(s) ? `https://${s}` : s))
  .refine((s) => s === '' || /^https:\/\/[^\s]+$/.test(s), 'Links must start with https://')

const activitySchema = z.object({
  name: z.string().trim().min(1, 'Give the task a name').max(60),
  group: z.enum(ACTIVITY_GROUPS),
  kind: z.enum(['main', 'bonus']),
  category: z.string().trim().max(40).nullable(),
  points: z.coerce.number().int().min(0).max(1000),
  active: z.boolean(),
  oneTime: z.boolean(),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable(),
  link: httpsUrl.transform((s) => s || null),
})

export async function createActivityAction(input: z.input<typeof activitySchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = activitySchema.parse(input)
    if (data.kind === 'main' && data.oneTime) throw new UserError('Main tasks repeat daily; make one-time tasks bonus tasks')
    await createActivity(toActor(me), { ...data, category: data.kind === 'bonus' ? data.category || null : null })
    revalidatePath('/', 'layout')
    return undefined
  })
}

export async function updateActivityAction(id: string, input: z.input<typeof activitySchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = activitySchema.parse(input)
    if (data.kind === 'main' && data.oneTime) throw new UserError('Main tasks repeat daily; make one-time tasks bonus tasks')
    await updateActivity(toActor(me), z.string().regex(/^[a-z0-9-]{2,40}$/).parse(id), { ...data, category: data.kind === 'bonus' ? data.category || null : null })
    revalidatePath('/', 'layout')
    return undefined
  })
}

export async function moveActivityAction(id: string, direction: -1 | 1): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await moveActivity(toActor(me), z.string().regex(/^[a-z0-9-]{2,40}$/).parse(id), z.union([z.literal(-1), z.literal(1)]).parse(direction))
    revalidatePath('/', 'layout')
    return undefined
  })
}

const categoriesSchema = z.array(z.string().trim().min(1).max(40)).max(30)

export async function updateBonusCategoriesAction(categories: string[]): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = categoriesSchema.parse(categories)
    await updateBonusCategories(toActor(me), [...new Set(data)])
    revalidatePath('/', 'layout')
    return undefined
  })
}

// One per line, '#' optional, lowercased, deduped — same box the compose UI's preset chips come from.
const hashtagListSchema = z
  .string()
  .max(2000)
  .transform((s) => [...new Set(s.split('\n').map((l) => l.trim().replace(/^#/, '').toLowerCase()).filter(Boolean))])
  .pipe(z.array(z.string().regex(HASHTAG_RE, 'Letters, numbers and underscores only')).max(50))

export async function updateGunHashtagsAction(hashtags: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = hashtagListSchema.parse(hashtags)
    await updateGunHashtags(toActor(me), data)
    revalidatePath('/', 'layout')
    return undefined
  })
}

const lines = (max: number, each: number) =>
  z
    .string()
    .max(max)
    .transform((s) => s.split('\n').map((l) => l.trim()).filter(Boolean))
    .pipe(z.array(z.string().max(each)).max(50))

/** A whole number typed into a form field, or left blank — never a link pasted by hand. */
const optionalPositiveInt = z
  .string()
  .trim()
  .refine((s) => s === '' || /^\d+$/.test(s), 'Enter a whole number')
  .transform((s) => (s === '' ? null : Number(s)))

const configSchema = z.object({
  dailyQuote: z.string().trim().max(500),
  motivations: lines(10000, 300),
  motivationHours: z.coerce.number().int().min(1).max(168),
  guruImages: lines(5000, 500).pipe(z.array(z.string().regex(/^(\/|https:\/\/)\S+$/, 'Image links must start with https:// or /'))),
  vachnamrut: z.string().trim().max(500),
  vachnamrutNo: optionalPositiveInt,
  swaminiVato: z.string().trim().max(500),
  vatoPrakaran: optionalPositiveInt,
  vatoBeg: optionalPositiveInt,
  vatoIncrement: optionalPositiveInt,
  achievementStages: z
    .string()
    .transform((s) => s.split(/[,\s]+/).filter(Boolean).map(Number))
    .pipe(z.array(z.number().int().positive().max(10_000_000)).min(1).max(12)),
  perfectDayBonus: z.coerce.number().int().min(0).max(1000),
})

export async function saveConfigAction(input: z.input<typeof configSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const c = configSchema.parse(input)
    await saveConfig(toActor(me), {
      dailyQuote: c.dailyQuote,
      motivations: c.motivations,
      motivationHours: c.motivationHours,
      guruImages: c.guruImages,
      vanchan: {
        vachnamrut: c.vachnamrut,
        vachnamrutNo: c.vachnamrutNo,
        swaminiVato: c.swaminiVato,
        vatoPrakaran: c.vatoPrakaran,
        vatoBeg: c.vatoBeg,
        vatoIncrement: c.vatoIncrement,
      },
      achievementStages: [...new Set(c.achievementStages)].sort((a, b) => a - b),
      perfectDayBonus: c.perfectDayBonus,
    })
    revalidatePath('/', 'layout')
    return undefined
  })
}

// ---------- Kshetra-admin member view ----------

export async function getMemberGunsAction(usernameInput: string, tab: 'received' | 'written'): Promise<Result<GunView[]>> {
  return run(async () => {
    const me = await requireUser()
    return getMemberGuns(toActor(me), username.parse(usernameInput), z.enum(['received', 'written']).parse(tab))
  })
}

export async function getKshetraReportAction(): Promise<Result<KshetraReportRow[]>> {
  return run(async () => {
    const me = await requireUser()
    return getKshetraReport(toActor(me))
  })
}

export async function getMemberLogsAction(usernameInput: string): Promise<Result<{ member: LogMember; days: DailyLogDay[] } | null>> {
  return run(async () => {
    const me = await requireUser()
    return getMemberLogs(toActor(me), username.parse(usernameInput))
  })
}

export async function getMemberBreakdownAction(
  usernameInput: string,
  period: 'month' | 'lifetime',
): Promise<Result<{ member: LogMember; totalDays: number; main: ActivityStat[]; bonus: ActivityStat[] } | null>> {
  return run(async () => {
    const me = await requireUser()
    return getMemberBreakdown(toActor(me), username.parse(usernameInput), z.enum(['month', 'lifetime']).parse(period))
  })
}
