import { z } from 'zod'
import { FEED_RANGES, FEED_SORTS, GUN_MAX, GUN_MIN, KSHETRAS, USERNAME_RE } from '@/lib/constants'

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_RE, 'Use 3–20 lowercase letters, numbers or _')
export const displayName = z.string().trim().min(1, 'Enter your name').max(60, 'Keep your name under 60 characters')
export const kshetra = z.enum(KSHETRAS, { message: 'Pick your Kshetra' })
export const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const uuid = z.uuid()
export const gunBody = z
  .string()
  .trim()
  .min(GUN_MIN, `Write at least ${GUN_MIN} characters`)
  .max(GUN_MAX, `Keep it under ${GUN_MAX} characters`)
export const feedQuery = z.object({
  sort: z.enum(FEED_SORTS).catch('hot'),
  range: z.enum(FEED_RANGES).catch('week'),
  kshetra: kshetra.nullable().catch(null),
  page: z.coerce.number().int().min(0).max(50).catch(0),
})
