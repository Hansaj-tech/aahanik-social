'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { requireUser, toActor } from '@/lib/dal/session'
import { acknowledgeLogsNotice, acknowledgeYearInAahanik, applyTicks, setTimezone, type TickResult } from '@/lib/dal/tracker'
import { markMedalsSeen } from '@/lib/dal/medals'
import { MEDAL_IDS, type MedalId } from '@/lib/medals'
import type { TickChange } from '@/lib/ticks'
import { dateKey } from './schemas'
import { run, type Result } from '@/lib/dal/result'
import { canChangeTimezone, isValidTimeZone } from '@/lib/policy'

const activityId = z.string().regex(/^[a-z0-9-]{2,40}$/)

const changes = z.array(z.object({ id: activityId, done: z.boolean(), date: dateKey })).min(1).max(100)

/** Saves a group of ticks and unticks together. */
export async function saveTicksAction(input: TickChange[]): Promise<Result<TickResult>> {
  return run(async () => {
    const me = await requireUser()
    return applyTicks(toActor(me), changes.parse(input), me.timezone)
  })
}

/** Called when leaving home after ticking. Saves anything not yet confirmed, then clears remembered
 * pages, so the leaderboard, the profile and home itself show the new totals. */
export async function leaveHomeAction(input: TickChange[]): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    if (input.length) await applyTicks(toActor(me), changes.parse(input), me.timezone)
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

export async function markMedalsSeenAction(ids: MedalId[]): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await markMedalsSeen(toActor(me), z.array(z.enum(MEDAL_IDS)).min(1).max(MEDAL_IDS.length).parse(ids))
    return undefined
  })
}

export async function acknowledgeYearInAahanikAction(year: number): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await acknowledgeYearInAahanik(toActor(me), z.number().int().min(2020).max(2100).parse(year))
    return undefined
  })
}
