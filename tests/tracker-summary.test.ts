import { describe, expect, it } from 'vitest'
import { addDays, streakFromDates } from '@/lib/policy'
import { advance, buildSummary, fullDayStreak, isStale, lastFullDate, taskStreak, type TrackerSummary } from '@/lib/tracker-summary'

const IDS = ['a', 'b', 'c']
const START = '2026-01-01'

/** Repeatable random numbers, so a failure can be run again. */
const rng = (seed: number) => () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)

describe('tracker summary', () => {
  it('always agrees with the full history, over months of ticks, gaps and late changes', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const rand = rng(seed)
      const history = new Map<string, Set<string>>()
      const full = new Set<string>()
      const from = (active: string) =>
        buildSummary({ logs: [...history].map(([date, ids]) => ({ date, ids: [...ids], points: ids.size * 10 })), fullDates: full, oneTime: [], rajipo: 0, active })
      let s: TrackerSummary = from(START)
      for (let n = 0; n < 120; n++) {
        const active = addDays(START, n)
        // Some days nobody opens the app, so the summary has to catch up later.
        if (rand() < 0.15) continue
        s = advance(s, active)
        for (const date of [active, addDays(active, -1)]) {
          const ids = new Set(IDS.filter(() => rand() < 0.9))
          history.set(date, ids)
          if (ids.size === IDS.length) full.add(date)
          else full.delete(date)
          s = { ...s, days: { ...s.days, [date]: { ids: [...ids], points: ids.size * 10, full: full.has(date) } } }
        }
        for (const id of IDS) expect(taskStreak(s, id, active)).toBe(streakFromDates([...history].filter(([, i]) => i.has(id)).map(([d]) => d), active))
        expect(fullDayStreak(s, active)).toBe(streakFromDates(full, active))
        expect(lastFullDate(s)).toBe([...full].sort().at(-1) ?? null)
        const rebuilt = from(active)
        for (const id of IDS) expect(taskStreak(rebuilt, id, active)).toBe(taskStreak(s, id, active))
        // Same size however long it runs.
        expect(Object.keys(s.days).length).toBeLessThanOrEqual(9)
      }
    }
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
