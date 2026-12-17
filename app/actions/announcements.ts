'use server'

import { revalidatePath } from 'next/cache'
import { requireUser, toActor } from '@/lib/dal/session'
import { dismissAnnouncement } from '@/lib/dal/announcements'
import { run, type Result } from '@/lib/dal/result'
import { docId } from './schemas'

export async function dismissAnnouncementAction(id: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await dismissAnnouncement(toActor(me), docId.parse(id))
    revalidatePath('/feed')
    revalidatePath('/notifications')
    return undefined
  })
}
