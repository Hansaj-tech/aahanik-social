import { describe, expect, it } from 'vitest'
import { birthdayIn, birthdaysOn } from '@/lib/birthday'
import { USERNAME_RE } from '@/lib/constants'
import { politeFirstName, politeName, usernameFor } from '@/lib/format'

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

describe('usernames from names', () => {
  it('uses the name, then counts up for the next person with the same one', () => {
    expect([1, 2, 11].map((n) => usernameFor(' Kavya  Shah ', n))).toEqual(['kavya_shah', 'kavya_shah2', 'kavya_shah11'])
    expect(usernameFor("José D'Souza-Rao", 1)).toBe('jose_dsouza_rao')
  })

  it('is always a valid username, and the number is never cut off', () => {
    for (const name of ['Bhagwatprasad Krishnakumar Brahmbhatt', 'Om', 'નિશા પટેલ', '🙏', 'A. B.', '__x__', 'Hansaj 123'])
      for (const n of [1, 2, 10, 1234]) {
        const u = usernameFor(name, n)
        expect(u).toMatch(USERNAME_RE)
        if (n > 1) expect(u.endsWith(String(n))).toBe(true)
      }
    expect(usernameFor('Om', 1)).toBe('om_aahanik')
    expect(usernameFor('નિશા પટેલ', 2)).toBe('aahanik2')
  })
})
