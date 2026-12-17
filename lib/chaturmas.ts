import { differenceInCalendarDays } from 'date-fns'

// Hidden for now: only placeholder seed content exists, not a real season. Flip to re-launch.
export const CHATURMAS_ENABLED = false

export type Lang = 'en' | 'gu'

export interface Bilingual {
  en: string
  gu: string
}

export interface ChaturmasSeasonConfig {
  year: number
  startDate: Date
  endDate: Date
  totalDays: number
}

export interface ChaturmasText {
  id: string
  name: string
  nameGu: string
  totalUnits: number
  order: number
  taskListMatch: string | null
  gradient: string
}

export interface ChaturmasReading {
  day: number
  textId: string
  unitLabel: Bilingual
  original: Bilingual
  keyTeaching: Bilingual
  memorablePassage: Bilingual
  storyCard: {
    title: Bilingual
    summary: Bilingual
    imageUrl: string
  }
}

export function pick(b: Bilingual, lang: Lang): string {
  return lang === 'gu' ? b.gu : b.en
}

export function dayKey(day: number): string {
  return String(day).padStart(3, '0')
}

export function getChaturmasDayNumber(date: Date, config: ChaturmasSeasonConfig): number | null {
  const diff = differenceInCalendarDays(date, config.startDate) + 1
  if (diff < 1 || diff > config.totalDays) return null
  return diff
}
