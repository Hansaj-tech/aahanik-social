import type { MedalTally } from '@/lib/tracker-summary'

/** What decides someone's medals: their totals, and what their days add up to. */
export interface MedalStats {
  rajipo: number
  longestStreak: number
  tally: MedalTally
  /** Not counting ones that were sent back. */
  gunsWritten: number
  gunsApproved: number
}

interface MedalInfo {
  id: string
  /** Anything devotional goes by its own plain name, never a made-up title. */
  name: string
  how: string
  level: 'easy' | 'medium' | 'hard'
  goal: number
  have: (s: MedalStats) => number
  /** Behind the medal when it is shown big: the deep corner, then the main colour. */
  colors: [string, string]
}

/** The 20 medals, in the order they are shown. Pictures are in public/medals, drawn by scripts/medals. */
export const MEDALS = [
  { id: 'first-light', name: 'First Light', how: 'Record your first day', level: 'easy', goal: 1, have: (s) => s.longestStreak, colors: ['#5a7bf0', '#ff9d8a'] },
  { id: 'super-day', name: 'Super Day', how: 'Finish every Aahanik in a day', level: 'easy', goal: 1, have: (s) => s.tally.counts.full, colors: ['#ff9a2e', '#ffc978'] },
  { id: 'streak-7', name: 'One Week', how: '7 day streak', level: 'easy', goal: 7, have: (s) => s.longestStreak, colors: ['#c4230c', '#ff6a2b'] },
  { id: 'gun-1', name: 'Kind Words', how: 'Write your first ગુણ', level: 'easy', goal: 1, have: (s) => s.gunsWritten, colors: ['#b3124f', '#f8487f'] },
  { id: 'aarti-7', name: 'Aarti', how: 'Both, 7 days in a row', level: 'easy', goal: 7, have: (s) => s.tally.best.aarti, colors: ['#4d0a26', '#b3203a'] },
  { id: 'shravan-21', name: 'Nitya Prerna', how: 'Heard on 21 days', level: 'medium', goal: 21, have: (s) => s.tally.counts['nitya-prerna-shravan'], colors: ['#04534f', '#12a594'] },
  { id: 'rajipo-1k', name: 'First Thousand', how: 'Reach 1,000 Rajipo', level: 'medium', goal: 1000, have: (s) => s.rajipo, colors: ['#a96a08', '#f2bc33'] },
  { id: 'rajipo-5k', name: 'Five Thousand', how: 'Reach 5,000 Rajipo', level: 'medium', goal: 5000, have: (s) => s.rajipo, colors: ['#a3203f', '#ff7566'] },
  { id: 'streak-30', name: 'One Month', how: '30 day streak', level: 'medium', goal: 30, have: (s) => s.longestStreak, colors: ['#142a9c', '#2f6bff'] },
  { id: 'mansi-21', name: 'Mansi', how: 'All 3, 21 days in a row', level: 'medium', goal: 21, have: (s) => s.tally.best.mansi, colors: ['#4a239e', '#9a78f5'] },
  { id: 'vachnamrut-30', name: 'Vachnamrut', how: 'Read on 30 days', level: 'medium', goal: 30, have: (s) => s.tally.counts['vachnamrut-vanchan'], colors: ['#0b4a27', '#2f9e44'] },
  { id: 'vato-30', name: 'Swamini Vato', how: 'Read on 30 days', level: 'medium', goal: 30, have: (s) => s.tally.counts['swamini-vato-vanchan'], colors: ['#171f63', '#4a5bd0'] },
  { id: 'chesta-30', name: 'Chesta', how: 'Done on 30 days', level: 'medium', goal: 30, have: (s) => s.tally.counts.chesta, colors: ['#5b0a5e', '#c026a8'] },
  { id: 'super-7', name: 'Super Week', how: '7 Super days in a row', level: 'medium', goal: 7, have: (s) => s.tally.best.full, colors: ['#0a4c9c', '#1fa8e8'] },
  { id: 'gun-25', name: 'Big Heart', how: '25 ગુણ approved', level: 'medium', goal: 25, have: (s) => s.gunsApproved, colors: ['#7d0618', '#e0202f'] },
  { id: 'streak-100', name: '100 Days', how: '100 day streak', level: 'hard', goal: 100, have: (s) => s.longestStreak, colors: ['#470419', '#c4123f'] },
  { id: 'rajipo-10k', name: 'Ten Thousand', how: 'Reach 10,000 Rajipo', level: 'hard', goal: 10000, have: (s) => s.rajipo, colors: ['#075f86', '#2cc4d6'] },
  { id: 'super-30', name: 'Super Month', how: '30 Super days in a row', level: 'hard', goal: 30, have: (s) => s.tally.best.full, colors: ['#2a0a66', '#6d28d9'] },
  { id: 'super-100', name: '100 Super Days', how: '100 Super days in all', level: 'hard', goal: 100, have: (s) => s.tally.counts.full, colors: ['#04392c', '#0c9c6c'] },
  { id: 'streak-365', name: 'One Year', how: '365 day streak', level: 'hard', goal: 365, have: (s) => s.longestStreak, colors: ['#0b0c14', '#c9a13a'] },
] as const satisfies readonly MedalInfo[]
export type Medal = (typeof MEDALS)[number]
export type MedalId = Medal['id']
export const MEDAL_IDS = MEDALS.map((m) => m.id) as [MedalId, ...MedalId[]]

export const progress = (m: Medal, s: MedalStats) => Math.min(m.goal, m.have(s))
export const isEarned = (m: Medal, s: MedalStats) => m.have(s) >= m.goal
export const earnedMedals = (s: MedalStats): MedalId[] => MEDALS.filter((m) => isEarned(m, s)).map((m) => m.id)
/** The hardest earned ones first, then the rest with the closest to being earned in front. */
export const medalsToShow = (s: MedalStats): Medal[] => {
  const part = (m: Medal) => progress(m, s) / m.goal
  return [...MEDALS.filter((m) => isEarned(m, s)).reverse(), ...MEDALS.filter((m) => !isEarned(m, s)).sort((a, b) => part(b) - part(a))]
}
