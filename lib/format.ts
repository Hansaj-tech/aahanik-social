import type { Gender } from '@/lib/constants'

const ADDRESS = { male: ['bhai', 'ભાઈ'], female: ['ben', 'બેન'] } as const

/** A person's name as the app shows it: "bhai" or "ben" joined to the first name, as in "Hansajbhai
 * Parmar" and "Nishaben Patel". The plain name for anyone whose gender isn't known, and left alone
 * if they already wrote it that way. Only for showing; the saved name stays as they typed it. */
export function politeName({ displayName, gender }: { displayName: string; gender?: Gender | null }): string {
  const name = displayName.trim()
  const [first, ...rest] = name.split(/\s+/)
  if (!gender || !first) return name
  const [latin, gujarati] = ADDRESS[gender]
  const has = (word: string, whole: boolean) => [latin, gujarati].some((a) => (whole ? word.toLowerCase() === a : word.toLowerCase().endsWith(a)))
  if (has(first, false) || (rest[0] && has(rest[0], true))) return name
  return [first + (/[\u0a80-\u0aff]$/.test(first) ? gujarati : latin), ...rest].join(' ')
}

/** The same, first name only. */
export const politeFirstName = (p: { displayName: string; gender?: Gender | null }) => politeName({ displayName: p.displayName.trim().split(/\s+/)[0], gender: p.gender })

/** The nth username to try for a name: "Kavya Shah" gives kavya_shah, then kavya_shah2, kavya_shah3 …
 * At most 20 characters, as USERNAME_RE asks. A name too short for one, or without Latin letters,
 * gets "aahanik" added. */
export function usernameFor(displayName: string, n: number): string {
  const slug = displayName
    .normalize('NFD')
    .replace(/[\u0300-\u036f'’.]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_|_$/g, '')
  const base = slug.length < 3 ? [slug, 'aahanik'].filter(Boolean).join('_') : slug
  const number = n > 1 ? String(n) : ''
  return base.slice(0, 20 - number.length).replace(/_$/, '') + number
}
