import { describe, expect, it } from 'vitest'
import { encouragement } from '@/lib/encouragement'

const tasks = [
  { name: 'Morning Aarti', group: 'aarti' },
  { name: 'Evening Aarti', group: 'aarti' },
  { name: '1st Mansi', group: 'mansi' },
  { name: '2nd Mansi', group: 'mansi' },
  { name: 'Vachnamrut Vanchan', group: 'vanchan' },
  { name: 'Chesta', group: 'pooja' },
] as const
const say = (done: number, hour = 8, day: 'today' | 'previous' = 'today') => encouragement({ left: tasks.slice(done), total: tasks.length, hour, day })

describe('encouragement', () => {
  it('opens the day by the time of day', () => {
    expect(say(0, 8)).toBe('Let’s start the day with Aarti')
    expect(say(0, 14)).toBe('Let’s begin with Aarti')
    expect(say(0, 21)).toBe('There’s still time. Begin with Aarti')
  })
  it('names what is next, then what is last', () => {
    expect(say(2)).toBe('Good start. Mansi is next')
    expect(say(3)).toBe('Only 3 to go. Mansi is next')
    expect(say(5)).toBe('Just one Chesta away from 100%')
    expect(encouragement({ left: [tasks[3]], total: 6, hour: 8, day: 'today' })).toBe('Just one Mansi away from 100%')
    expect(encouragement({ left: [tasks[1]], total: 6, hour: 8, day: 'today' })).toBe('Just an Aarti away from 100%')
  })
  it('celebrates 100% and handles an empty list', () => {
    expect(say(6)).toBe('All done. Jai Swaminarayan!')
    expect(encouragement({ left: [], total: 0, hour: 8, day: 'today' })).toBe('Nothing to tick today')
  })
  it('does not talk about starting the day when filling in yesterday', () => {
    expect(say(0, 8, 'previous')).toBe('Fill in what you did')
    expect(say(2, 8, 'previous')).toBe('4 left to fill in')
  })
})
