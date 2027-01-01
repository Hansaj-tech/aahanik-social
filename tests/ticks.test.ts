import { describe, expect, it } from 'vitest'
import { mergeTicks, NO_AAHANIK, project, type TickView } from '@/lib/ticks'

const D = '2026-12-31'
const Y = '2026-12-30'
const task = (id: string, kind: 'main' | 'bonus' = 'main', oneTime = false) => ({ id, points: 10, kind, oneTime })
const rules = { today: D, tasks: [task('a'), task('b'), task('x', 'bonus'), task('once', 'bonus', true)], mainOn: { [D]: ['a', 'b'], [Y]: ['a', 'b'] }, fullDayBonus: 20 }
const day = (ids: string[], points: number, none = false) => ({ done: ids, ids, points, none })
// Yesterday is a full day (both mains done); today has only one of two, so it isn't.
const base: TickView = { days: { [D]: day(['a'], 10), [Y]: day(['a', 'b'], 40) }, streaks: { a: 5, b: 4 }, rajipo: 500, settled: 3, streak: 4 }
const empty: TickView = { ...base, days: { [D]: day([], 0), [Y]: day([], 0) }, streak: 0 }
const on = (id: string, date = D) => ({ id, done: true, date })
const off = (id: string, date = D) => ({ id, done: false, date })

describe('ticks on the phone', () => {
  it('moves points and streaks straight away, with the bonus on the tap that completes the day', () => {
    expect(project(base, [on('x')], rules)).toMatchObject({ rajipo: 510, streak: 4 }) // bonus alone doesn't make today full
    expect(project(base, [on('x'), on('b')], rules)).toMatchObject({ rajipo: 540, streak: 5, streaks: { a: 5, b: 5 }, days: { [D]: { points: 50 } } })
  })
  it('ends where it started when a tap is undone, or already saved', () => {
    expect(project(base, [on('b'), off('b')], rules)).toEqual({ ...base, days: { ...base.days, [D]: day(['a'], 10) } })
    expect(project(base, [on('a')], rules)).toEqual(base)
  })
  it('takes the bonus back when a full day is broken, and leaves the original alone', () => {
    const before = structuredClone(base)
    expect(project(base, [off('b', Y)], rules)).toMatchObject({ rajipo: 470, streak: 0, days: { [Y]: { done: ['a'], points: 10 } } })
    expect(base).toEqual(before)
  })
  it('counts a day for the streak only once every main task is done', () => {
    expect(project(empty, [on('x')], rules).streak).toBe(0) // a bonus task alone isn't enough
    expect(project(empty, [on('a')], rules).streak).toBe(0) // only one of two main tasks
    expect(project(empty, [on('a'), on('b')], rules).streak).toBe(1) // both mains: today is full
    // Filling in both of yesterday's main tasks joins today to the days before it.
    expect(project(empty, [on('a', Y), on('b', Y)], rules).streak).toBe(4)
    expect(project(base, [off('a')], rules).streak).toBe(4) // today was never full anyway; yesterday alone carries it
    expect(project(base, [off('a', Y), off('b', Y)], rules).streak).toBe(0) // yesterday's full day is broken
  })
  it('does not count “No Aahanik” for the streak — only a full day does', () => {
    expect(project(empty, [on(NO_AAHANIK), on(NO_AAHANIK, Y)], rules)).toMatchObject({ streak: 0, rajipo: 500, days: { [D]: { none: true, points: 0 } } })
    expect(project(empty, [on(NO_AAHANIK), on('a')], rules)).toMatchObject({ streak: 0, days: { [D]: { none: false, done: ['a'] } } }) // one main still isn't a full day
    expect(project(base, [on(NO_AAHANIK)], rules)).toEqual(base)
    expect(project(project(empty, [on(NO_AAHANIK)], rules), [off(NO_AAHANIK)], rules)).toEqual(empty)
  })
  it('ignores tasks and days that aren’t on screen', () => {
    expect(project(base, [on('gone'), on('b', '2026-12-01')], rules)).toEqual(base)
  })
  it('keeps only the latest tap for each task and day', () => {
    expect(mergeTicks([on('a'), on('b')], [off('a'), on('a', Y)])).toEqual([off('a'), on('b'), on('a', Y)])
  })
})
