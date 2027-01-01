import { describe, expect, it } from 'vitest'
import { birthdayIn, birthdaysOn } from '@/lib/birthday'
import { politeFirstName, politeName } from '@/lib/format'

const named = (displayName: string, gender?: 'male' | 'female' | null) => politeName({ displayName, gender })

describe('names', () => {
  it('adds bhai or ben to the first name, and nothing when the gender isn’t known', () => {
    expect(named('Hansaj Parmar', 'male')).toBe('Hansajbhai Parmar')
    expect(named(' Nisha  Patel ', 'female')).toBe('Nishaben Patel')
    expect(named('Hansaj Parmar')).toBe('Hansaj Parmar')
    expect(named('Hansaj', null)).toBe('Hansaj')
    expect(politeFirstName({ displayName: 'Nisha Patel', gender: 'female' })).toBe('Nishaben')
  })
  it('doesn’t say it twice when they already wrote it', () => {
    expect(named('Rameshbhai Shah', 'male')).toBe('Rameshbhai Shah')
    expect(named('Ramesh Bhai Shah', 'male')).toBe('Ramesh Bhai Shah')
    expect(named('Nishaben', 'female')).toBe('Nishaben')
    expect(named('Reuben Shah', 'male')).toBe('Reubenbhai Shah')
  })
  it('matches a name written in Gujarati', () => {
    expect(named('રમેશ શાહ', 'male')).toBe('રમેશભાઈ શાહ')
    expect(named('નિશા', 'female')).toBe('નિશાબેન')
  })
})

describe('birthdays', () => {
  it('moves 29 February to the 28th in a year without one', () => {
    expect(birthdayIn(2027, '02-29')).toBe('2027-02-28')
    expect(birthdayIn(2028, '02-29')).toBe('2028-02-29')
    expect(birthdayIn(2027, '06-15')).toBe('2027-06-15')
    expect(birthdaysOn('2027-02-28')).toEqual(['02-28', '02-29'])
    expect(birthdaysOn('2028-02-28')).toEqual(['02-28'])
    expect(birthdaysOn('2028-02-29')).toEqual(['02-29'])
  })
})
