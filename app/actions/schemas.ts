import { z } from 'zod'
import { FEED_RANGES, FEED_SORTS, GENDERS, GUN_COMMENT_MAX, GUN_MAX, GUN_MIN, HASHTAG_RE, KSHETRAS, USERNAME_RE } from '@/lib/constants'

export const username = z
  .string()
  .trim()
  .toLowerCase()
  .regex(USERNAME_RE, 'Use 3–20 lowercase letters, numbers or _')
export const displayName = z.string().trim().min(1, 'Enter your name').max(60, 'Keep your name under 60 characters')
export const kshetra = z.enum(KSHETRAS, { message: 'Pick your Kshetra' })
export const dateKey = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
export const birthDate = dateKey.refine((d) => d <= new Date().toISOString().slice(0, 10), 'Enter a valid birthday')
export const gender = z.enum(GENDERS, { message: 'Pick your gender' })
/** A Firestore auto-generated document id (20 alphanumeric chars) — not an RFC UUID. */
export const docId = z
  .string()
  .regex(/^[A-Za-z0-9_-]{1,64}$/, 'Invalid id')
export const gunBody = z
  .string()
  .trim()
  .min(GUN_MIN, `Write at least ${GUN_MIN} characters`)
  .max(GUN_MAX, `Keep it under ${GUN_MAX} characters`)
export const gunCommentBody = z
  .string()
  .trim()
  .min(1, 'Write something')
  .max(GUN_COMMENT_MAX, `Keep it under ${GUN_COMMENT_MAX} characters`)
export const hashtag = z.string().trim().toLowerCase().regex(HASHTAG_RE)
export const feedQuery = z.object({
  sort: z.enum(FEED_SORTS).catch('hot'),
  range: z.enum(FEED_RANGES).catch('week'),
  kshetra: kshetra.nullable().catch(null),
  hashtag: hashtag.nullable().catch(null),
  page: z.coerce.number().int().min(0).max(50).catch(0),
})
