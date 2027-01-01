import { existsSync } from 'node:fs'
import { expect, it } from 'vitest'
import { earnedMedals, isEarned, MEDALS, medalsToShow, progress, type MedalStats } from '@/lib/medals'
import { buildSummary, medalTally } from '@/lib/tracker-summary'

const tally = medalTally(buildSummary({ logs: [], fullDates: [], oneTime: [], rajipo: 0, active: '2027-01-01' }))
const nobody: MedalStats = { rajipo: 0, longestStreak: 0, tally, gunsWritten: 0, gunsApproved: 0 }

it('gives a new person no medals', () => {
  expect(earnedMedals(nobody)).toEqual([])
})

it('gives a medal at its goal, not one short of it', () => {
  expect(earnedMedals({ ...nobody, longestStreak: 6 })).toEqual(['first-light'])
  expect(earnedMedals({ ...nobody, longestStreak: 7 })).toEqual(['first-light', 'streak-7'])
  expect(earnedMedals({ ...nobody, rajipo: 999 })).toEqual([])
  expect(earnedMedals({ ...nobody, rajipo: 10_000 })).toEqual(['rajipo-1k', 'rajipo-5k', 'rajipo-10k'])
  expect(earnedMedals({ ...nobody, gunsWritten: 30, gunsApproved: 24 })).toEqual(['gun-1'])
  expect(earnedMedals({ ...nobody, tally: { ...tally, best: { full: 30, aarti: 7, mansi: 20 }, counts: { ...tally.counts, full: 30 } } })).toEqual(['super-day', 'aarti-7', 'super-7', 'super-30'])
})

it('shows the hardest earned medals first, then the closest to being earned', () => {
  const shown = medalsToShow({ ...nobody, longestStreak: 90, rajipo: 1200 }).map((m) => m.id)
  expect(shown.slice(0, 5)).toEqual(['streak-30', 'rajipo-1k', 'streak-7', 'first-light', 'streak-100'])
  expect(shown).toHaveLength(MEDALS.length)
})

it('can earn every medal, and never shows more than its goal', () => {
  const n = 1_000_000
  const all: MedalStats = { rajipo: n, longestStreak: n, gunsWritten: n, gunsApproved: n, tally: { now: tally.now, best: { full: n, aarti: n, mansi: n }, counts: { full: n, 'vachnamrut-vanchan': n, 'swamini-vato-vanchan': n, 'nitya-prerna-shravan': n, chesta: n } } }
  for (const m of MEDALS) {
    expect(isEarned(m, all)).toBe(true)
    expect(progress(m, all)).toBe(m.goal)
  }
})

it('has a picture for every medal: small, large and to share', () => {
  for (const m of MEDALS) for (const file of [`${m.id}.webp`, `${m.id}-large.webp`, `${m.id}-share.png`]) expect(existsSync(`public/medals/${file}`), file).toBe(true)
})
