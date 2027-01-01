'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { acknowledgeBadgeCelebration, acknowledgeLogsNotice, setActivity, setTimezone } from '@/lib/dal/tracker'
import { run, type Result } from '@/lib/dal/result'
import { BACKFILL_DAYS } from '@/lib/constants'
import { canChangeTimezone, isValidTimeZone } from '@/lib/policy'

const activityId = z.string().regex(/^[a-z0-9-]{2,40}$/)

/** Tick or untick a task. The server decides which day it counts for. `daysAgo`: 0 = today,
 * 1..BACKFILL_DAYS = that many days back (the Home date picker's "fill in a missed day"). */
export async function toggleActivityAction(
  id: string,
  done: boolean,
  daysAgo: number = 0,
): Promise<Result<{ todayPoints: number; rajipo: number; streak: number }>> {
  return run(async () => {
    const me = await requireUser()
    const result = await setActivity(
      toActor(me),
      activityId.parse(id),
      z.boolean().parse(done),
      z.number().int().min(0).max(BACKFILL_DAYS).parse(daysAgo),
      me.timezone,
    )
    // Ticking is batched (ticksSettledAction, below) so a rapid burst doesn't revalidate on
    // every tap. Un-ticking is a deliberate correction, not part of that burst — revalidate
    // right away so a stale pre-removal snapshot can't resurface it if the page re-renders
    // from the server before the debounce would otherwise have fired.
    if (!done) revalidatePath('/', 'layout')
    return result
  })
}

/** Called once after a burst of ticks: clears remembered pages so the leaderboard and profile catch up. */
export async function ticksSettledAction(): Promise<Result> {
  return run(async () => {
    await requireUser()
    revalidatePath('/', 'layout')
    return undefined
  })
}

/** Keep the user's timezone current so the 3 AM cutoff follows them. */
export async function syncTimezoneAction(tz: string): Promise<Result<{ changed: boolean }>> {
  return run(async () => {
    const me = await requireUser()
    const value = z.string().max(64).parse(tz)
    if (!isValidTimeZone(value) || value === me.timezone || !canChangeTimezone(me.timezoneChangedAt)) return { changed: false }
    await setTimezone(toActor(me), value)
    revalidatePath('/')
    return { changed: true }
  })
}

export async function acknowledgeLogsNoticeAction(): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await acknowledgeLogsNotice(toActor(me))
    revalidatePath('/')
    return undefined
  })
}

export async function acknowledgeBadgeCelebrationAction(index: number): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await acknowledgeBadgeCelebration(toActor(me), z.number().int().min(0).max(20).parse(index))
    return undefined
  })
}
