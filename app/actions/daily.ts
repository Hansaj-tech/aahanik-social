'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { getLog, setTask, submitDay } from '@/lib/dal/daily'
import { run, type Result } from '@/lib/dal/result'
import { TASK_NAMES } from '@/lib/constants'
import { dateKey } from './schemas'

const toggleSchema = z.object({ date: dateKey, task: z.enum(TASK_NAMES), done: z.boolean() })

export async function toggleTaskAction(input: z.input<typeof toggleSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { date, task, done } = toggleSchema.parse(input)
    await setTask(toActor(me), date, task, done)
    return undefined
  })
}

export async function submitDayAction(date: string): Promise<Result<{ points: number; streak: number }>> {
  return run(async () => {
    const me = await requireUser()
    const res = await submitDay(toActor(me), dateKey.parse(date))
    revalidatePath('/today')
    revalidatePath(`/u/${me.username}`)
    return res
  })
}

export async function getTodayAction(
  date: string,
): Promise<Result<{ tasks: Record<string, boolean>; submitted: boolean; pointsAwarded: number }>> {
  return run(async () => {
    const me = await requireUser()
    const log = await getLog(toActor(me), dateKey.parse(date))
    return { tasks: log?.tasks ?? {}, submitted: log?.submitted ?? false, pointsAwarded: log?.pointsAwarded ?? 0 }
  })
}
