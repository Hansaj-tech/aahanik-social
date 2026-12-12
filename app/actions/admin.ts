'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { createAnnouncement, deleteAnnouncement } from '@/lib/dal/announcements'
import { setRole } from '@/lib/dal/users'
import { run, UserError, type Result } from '@/lib/dal/result'
import { kshetra, username, uuid } from './schemas'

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
    await deleteAnnouncement(toActor(me), uuid.parse(id))
    revalidatePath('/', 'layout')
    return undefined
  })
}

const roleSchema = z.object({
  username,
  role: z.enum(['member', 'kshetra_admin', 'admin']),
  adminKshetras: z.array(kshetra).max(12),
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
