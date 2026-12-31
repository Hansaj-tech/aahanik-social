import { describe, expect, it } from 'vitest'
import { mergeTicks, project, type TickView } from '@/lib/ticks'

const D = '2026-12-31'
const Y = '2026-12-30'
const task = (id: string, kind: 'main' | 'bonus' = 'main', oneTime = false) => ({ id, points: 10, kind, oneTime })
const rules = { today: D, tasks: [task('a'), task('b'), task('x', 'bonus'), task('once', 'bonus', true)], mainOn: { [D]: ['a', 'b'], [Y]: ['a', 'b'] }, fullDayBonus: 20 }
const base: TickView = { days: { [D]: { done: ['a'], points: 10 }, [Y]: { done: ['a', 'b'], points: 40 } }, streaks: { a: 5, b: 4 }, rajipo: 500, streak: 4 }
const on = (id: string, date = D) => ({ id, done: true, date })
const off = (id: string, date = D) => ({ id, done: false, date })

describe('ticks on the phone', () => {
  it('moves points and streaks straight away, with the bonus on the tap that completes the day', () => {
    expect(project(base, [on('x')], rules)).toMatchObject({ rajipo: 510, streak: 4 })
    expect(project(base, [on('x'), on('b')], rules)).toMatchObject({ rajipo: 540, streak: 5, streaks: { a: 5, b: 5 }, days: { [D]: { points: 50 } } })
  })
  it('ends where it started when a tap is undone, or already saved', () => {
    expect(project(base, [on('b'), off('b')], rules)).toEqual({ ...base, days: { ...base.days, [D]: { done: ['a'], points: 10 } } })
    expect(project(base, [on('a')], rules)).toEqual(base)
  })
  it('takes the bonus back when a full day is broken, and leaves the original alone', () => {
    const before = structuredClone(base)
    expect(project(base, [off('b', Y)], rules)).toMatchObject({ rajipo: 470, streak: 3, days: { [Y]: { done: ['a'], points: 10 } } })
    expect(base).toEqual(before)
  })
  it('ignores tasks and days that aren’t on screen', () => {
    expect(project(base, [on('gone'), on('b', '2026-12-01')], rules)).toEqual(base)
  })
  it('keeps only the latest tap for each task and day', () => {
    expect(mergeTicks([on('a'), on('b')], [off('a'), on('a', Y)])).toEqual([off('a'), on('b'), on('a', Y)])
  })
})
