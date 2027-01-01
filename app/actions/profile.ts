'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { updateProfile, deleteAccount, getBirthdaysToday, setMissingDetails, type PublicUser } from '@/lib/dal/users'
import { exportMyData, type MyDataExport } from '@/lib/dal/export-data'
import { run, UserError, type Result } from '@/lib/dal/result'
import { localDateFor } from '@/lib/policy'
import { birthDate, displayName, gender, kshetra } from './schemas'

const schema = z.object({
  displayName,
  kshetra,
  birthDate,
})

export async function updateProfileAction(input: z.input<typeof schema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const data = schema.parse(input)
    const res = await updateProfile(toActor(me), data)
    if (!res.ok) throw new UserError(res.error)
    revalidatePath('/', 'layout')
    return undefined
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
    await setMissingDetails(toActor(me), data)
    revalidatePath('/', 'layout')
    return undefined
  })
}
