import { describe, expect, it } from 'vitest'
import { addDays, longestRun, streakFromDates } from '@/lib/policy'
import { BACKFILL_DAYS } from '@/lib/constants'
import { advance, buildSummary, dayMark, isStale, lastRecordedDate, medalTally, recordedStreak, settledStreak, type TrackerSummary } from '@/lib/tracker-summary'

const IDS = ['morning-aarti', 'evening-aarti', 'chesta']
const START = '2026-01-01'

/** Repeatable random numbers, so a failure can be run again. */
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)

describe('tracker summary', () => {
  it('always agrees with the full history, over months of ticks, gaps and late changes', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const rand = rng(seed)
      const history = new Map<string, Set<string>>()
      const full = new Set<string>()
      const none = new Set<string>()
      const from = (active: string) =>
        buildSummary({ logs: [...history].map(([date, ids]) => ({ date, ids: [...ids], points: ids.size * 10, none: none.has(date) })), fullDates: full, oneTime: [], rajipo: 0, active })
      let s: TrackerSummary = from(START)
      for (let n = 0; n < 120; n++) {
        const active = addDays(START, n)
        // Some days nobody opens the app, so the summary has to catch up later.
        if (rand() < 0.15) continue
        s = advance(s, active)
        for (const date of [active, addDays(active, -1)]) {
          const ids = new Set(rand() < 0.1 ? [] : IDS.filter(() => rand() < 0.9))
          if (!ids.size && rand() < 0.5) none.add(date)
          else none.delete(date)
          history.set(date, ids)
          if (ids.size === IDS.length) full.add(date)
          else full.delete(date)
          s = { ...s, days: { ...s.days, [date]: { ids: [...ids], points: ids.size * 10, full: full.has(date), none: none.has(date) } } }
        }
        const recorded = new Set([...history].filter(([d, i]) => i.size > 0 || none.has(d)).map(([d]) => d))
        expect(recordedStreak(s, active)).toBe(streakFromDates(recorded, active))
        // A streak ending on the last day that can't be filled in any more, whatever happened since.
        const old = addDays(active, -BACKFILL_DAYS - 1)
        expect(settledStreak(s, active)).toBe(recorded.has(old) ? streakFromDates([...recorded].filter((d) => d <= old), old) : 0)
        expect(lastRecordedDate(s)).toBe([...recorded].sort().at(-1) ?? null)
        const rebuilt = from(active)
        const withAll = (...ids: string[]) => [...history].filter(([, i]) => ids.every((id) => i.has(id))).map(([d]) => d)
        const tally = medalTally(s)
        expect(tally.best).toEqual({ full: longestRun(full), aarti: longestRun(withAll('morning-aarti', 'evening-aarti')), mansi: 0 })
        expect(tally.counts).toMatchObject({ full: full.size, chesta: withAll('chesta').length, 'vachnamrut-vanchan': 0 })
        expect(medalTally(rebuilt)).toMatchObject({ best: tally.best, counts: tally.counts })
        // Same size however long it runs.
        expect(Object.keys(s.days).length).toBeLessThanOrEqual(9)
      }
    }
  })

  it('marks a day by the best thing recorded on it', () => {
    expect(dayMark(undefined)).toBe('empty')
    expect(dayMark({ ids: [], full: false, none: false })).toBe('empty')
    expect(dayMark({ ids: [], full: false, none: true })).toBe('none')
    expect(dayMark({ ids: ['a'], full: false, none: false })).toBe('some')
    expect(dayMark({ ids: ['a'], full: true, none: false })).toBe('full')
  })

  it('knows when it can no longer be trusted', () => {
    const s = buildSummary({ logs: [], fullDates: [], oneTime: [], rajipo: 50, active: START })
    expect(isStale(undefined, 50, START)).toBe(true)
    expect(isStale(s, 50, START)).toBe(false)
    expect(isStale(s, 60, START)).toBe(true) // saved without updating the summary
    expect(isStale(s, 50, addDays(START, -1))).toBe(false) // travelled west
    expect(isStale(s, 50, addDays(START, -5))).toBe(true)
  })
})
