'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { updateProfile, deleteAccount } from '@/lib/dal/users'
import { exportMyData, type MyDataExport } from '@/lib/dal/export-data'
import { run, UserError, type Result } from '@/lib/dal/result'
import { displayName, kshetra, username } from './schemas'

const schema = z.object({
  username,
  displayName,
  kshetra,
  bio: z.string().trim().max(280, 'Keep your bio under 280 characters').transform((s) => s || null),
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
