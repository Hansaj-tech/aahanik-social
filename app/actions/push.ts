'use server'

import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { listReminders, removeSubscription, saveReminder, saveSubscription, type ReminderPref } from '@/lib/dal/push'
import { run, type Result } from '@/lib/dal/result'

const subscribeSchema = z.object({
  endpoint: z.string().url().max(2000),
  keys: z.object({ p256dh: z.string().min(1).max(500), auth: z.string().min(1).max(500) }),
})

export async function subscribePushAction(input: z.input<typeof subscribeSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { endpoint, keys } = subscribeSchema.parse(input)
    await saveSubscription(toActor(me), endpoint, keys.p256dh, keys.auth)
    return undefined
  })
}

export async function unsubscribePushAction(endpoint: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await removeSubscription(toActor(me), z.string().url().max(2000).parse(endpoint))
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

export async function saveReminderAction(input: z.input<typeof reminderSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await saveReminder(toActor(me), reminderSchema.parse(input))
    return undefined
  })
}
