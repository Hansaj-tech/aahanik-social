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
