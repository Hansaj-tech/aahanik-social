'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { updateProfile, deleteAccount, getBirthdaysToday, setMissingDetails, type PublicUser } from '@/lib/dal/users'
import { exportMyData, type MyDataExport } from '@/lib/dal/export-data'
import { run, UserError, type Result } from '@/lib/dal/result'
import { localDateFor } from '@/lib/policy'
import { birthDate, displayName, gender, kshetra, username } from './schemas'

const schema = z.object({
  username,
  displayName,
  kshetra,
  bio: z.string().trim().max(280, 'Keep your bio under 280 characters').transform((s) => s || null),
  birthDate,
  gender,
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
    return getBirthdaysToday(toActor(me), localDateFor(me.timezone), scope === 'everyone' ? 'everyone' : 'kshetra')
  })
}

const missingDetails = z.object({ birthDate: birthDate.optional(), gender: gender.optional() })

export async function fillDetailsAction(input: z.input<typeof missingDetails>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = missingDetails.parse(input)
    // Never overwrites what's already there (e.g. a double submit, or filled in on another device).
    await setMissingDetails(toActor(me), { birthDate: me.birthDate ? undefined : data.birthDate, gender: me.gender ? undefined : data.gender })
    revalidatePath('/', 'layout')
    return undefined
  })
}
