'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { updateProfile, deleteAccount, getBirthdaysToday, setBirthDate, type PublicUser } from '@/lib/dal/users'
import { exportMyData, type MyDataExport } from '@/lib/dal/export-data'
import { run, UserError, type Result } from '@/lib/dal/result'
import { dateKey, displayName, kshetra, username } from './schemas'

const schema = z.object({
  username,
  displayName,
  kshetra,
  bio: z.string().trim().max(280, 'Keep your bio under 280 characters').transform((s) => s || null),
  birthDate: dateKey.refine((d) => d <= new Date().toISOString().slice(0, 10), 'Enter a valid birthday'),
})

export async function updateProfileAction(input: z.input<typeof schema>): Promise<Result<{ username: string }>> {
  return run(async () => {
    const me = await requireUser()
    const data = schema.parse(input)
    const res = await updateProfile(toActor(me), data)
    if (!res.ok) throw new UserError(res.error)
    revalidatePath('/', 'layout')
    return { username: data.username }
  })
}

export async function deleteAccountAction(): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await deleteAccount(toActor(me))
    return undefined
  })
}

export async function exportMyDataAction(): Promise<Result<MyDataExport>> {
  return run(async () => {
    const me = await requireUser()
    return exportMyData(toActor(me))
  })
}

export async function getBirthdaysAction(scope: 'kshetra' | 'everyone'): Promise<Result<PublicUser[]>> {
  return run(async () => {
    const me = await requireUser()
    return getBirthdaysToday(toActor(me), scope === 'everyone' ? 'everyone' : 'kshetra')
  })
}

const fillBirthdaySchema = z.object({
  birthDate: dateKey.refine((d) => d <= new Date().toISOString().slice(0, 10), 'Enter a valid birthday'),
})

export async function fillBirthdayAction(input: z.input<typeof fillBirthdaySchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    // Already filled (e.g. a double submit, or they already did this on another device) —
    // nothing to do, and never lets a later call overwrite what's already there.
    if (me.birthDate) return undefined
    const { birthDate } = fillBirthdaySchema.parse(input)
    await setBirthDate(toActor(me), birthDate)
    revalidatePath('/', 'layout')
    return undefined
  })
}
