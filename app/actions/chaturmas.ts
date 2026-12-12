'use server'

import { z } from 'zod'
import { format } from 'date-fns'
import { requireUser, toActor } from '@/lib/dal/session'
import { addFeedback, getProgress, getReading, markRead, saveReading, seed } from '@/lib/dal/chaturmas'
import { run, type Result } from '@/lib/dal/result'
import type { ChaturmasReading } from '@/lib/chaturmas'
import { chaturmasSeed } from '@/data/chaturmas-seed'
import { dateKey } from './schemas'

const textId = z.string().regex(/^[A-Za-z0-9_-]{1,40}$/)
const day = z.number().int().min(1).max(400)

export async function getReadingAction(t: string, d: number): Promise<Result<ChaturmasReading | null>> {
  return run(async () => {
    await requireUser()
    return getReading(textId.parse(t), day.parse(d))
  })
}

export async function getProgressAction(t: string): Promise<Result<number[]>> {
  return run(async () => {
    const me = await requireUser()
    return getProgress(toActor(me), textId.parse(t))
  })
}

export async function markReadAction(t: string, d: number, date: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await markRead(toActor(me), textId.parse(t), day.parse(d), dateKey.parse(date))
    return undefined
  })
}

const feedbackSchema = z.object({ day, date: dateKey, note: z.string().trim().min(1).max(280) })

export async function feedbackAction(input: z.input<typeof feedbackSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { day, date, note } = feedbackSchema.parse(input)
    await addFeedback(toActor(me), day, date, note)
    return undefined
  })
}

const bi = z.object({ en: z.string().max(20000), gu: z.string().max(20000) })
const readingSchema = z.object({
  day,
  textId,
  unitLabel: bi,
  original: bi,
  keyTeaching: bi,
  memorablePassage: bi,
  storyCard: z.object({ title: bi, summary: bi, imageUrl: z.string().max(500).regex(/^(\/|https:\/\/)/, 'Use a /path or https:// URL') }),
})

export async function saveReadingAction(input: z.input<typeof readingSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await saveReading(toActor(me), readingSchema.parse(input))
    return undefined
  })
}

export async function seedChaturmasAction(): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const fmt = (d: Date) => format(d, 'yyyy-MM-dd')
    await seed(toActor(me), {
      config: { ...chaturmasSeed.config, startDate: fmt(chaturmasSeed.config.startDate), endDate: fmt(chaturmasSeed.config.endDate) },
      texts: chaturmasSeed.texts,
    })
    return undefined
  })
}
