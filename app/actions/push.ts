'use server'

import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { listReminders, removeFcmToken, saveFcmToken, saveReminder, type ReminderPref } from '@/lib/dal/push'
import { run, type Result } from '@/lib/dal/result'

export async function subscribePushAction(token: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await saveFcmToken(toActor(me), z.string().min(1).max(4000).parse(token))
    return undefined
  })
}

export async function unsubscribePushAction(token: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await removeFcmToken(toActor(me), z.string().min(1).max(4000).parse(token))
    return undefined
  })
}

export async function listRemindersAction(): Promise<Result<ReminderPref[]>> {
  return run(async () => {
    const me = await requireUser()
    return listReminders(toActor(me))
  })
}

const reminderSchema = z.object({
  activityId: z.string().regex(/^[a-z0-9-]{2,40}$/),
  enabled: z.boolean(),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
  daysOfWeek: z.array(z.number().int().min(0).max(6)).max(7),
})

export async function saveRemindersAction(input: z.input<typeof reminderSchema>[]): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await Promise.all(z.array(reminderSchema).max(50).parse(input).map((pref) => saveReminder(toActor(me), pref)))
    return undefined
  })
}
