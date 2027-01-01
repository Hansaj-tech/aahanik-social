import { describe, expect, it } from 'vitest'
import {
  activeDateFor,
  canEditGun,
  canChangeTimezone,
  addRevokedSession,
  nextUploadCount,
  isOwnPhotoPath,
  safeRedirectPath,
  canHideGun,
  canModerate,
  canViewGun,
  displayStreak,
  escapeLike,
  isWithinWindow,
  streakFromDates,
  tierIndex,
  type Actor,
} from '@/lib/policy'

const member: Actor = { id: 'm', role: 'member', kshetra: 'K1', adminKshetras: [] }
const k2Admin: Actor = { id: 'k', role: 'kshetra_admin', kshetra: 'K1', adminKshetras: ['K2', 'K3'] }
const admin: Actor = { id: 'a', role: 'admin', kshetra: 'K1', adminKshetras: [] }

describe('moderation', () => {
  it('only admins of the gun Kshetra (or app admins) can moderate', () => {
    expect(canModerate(member, 'K2')).toBe(false)
    expect(canModerate(k2Admin, 'K2')).toBe(true)
    expect(canModerate(k2Admin, 'K1')).toBe(false)
    expect(canModerate(admin, 'K9')).toBe(true)
  })
})

describe('gun visibility', () => {
  const gun = { authorId: 'x', subjectId: 'y', kshetra: 'K2', status: 'pending' as const }
  it('pending guns are visible only to author, subject and moderators', () => {
    expect(canViewGun(member, gun)).toBe(false)
    expect(canViewGun({ ...member, id: 'x' }, gun)).toBe(true)
    expect(canViewGun({ ...member, id: 'y' }, gun)).toBe(true)
    expect(canViewGun(k2Admin, gun)).toBe(true)
  })
  it('only the subject can hide, and only approved/hidden guns', () => {
    expect(canHideGun({ ...member, id: 'y' }, { ...gun, status: 'approved' })).toBe(true)
    expect(canHideGun({ ...member, id: 'x' }, { ...gun, status: 'approved' })).toBe(false)
    expect(canHideGun({ ...member, id: 'y' }, gun)).toBe(false)
  })
  it('only the author can edit or delete, regardless of status', () => {
    expect(canEditGun({ ...member, id: 'x' }, gun)).toBe(true)
    expect(canEditGun({ ...member, id: 'y' }, gun)).toBe(false)
    expect(canEditGun({ ...member, id: 'x' }, { ...gun, status: 'approved' })).toBe(true)
  })
})

describe('active day (3 AM cutoff)', () => {
  it('is still yesterday before 3 AM local time', () => {
    // 2026-12-13 21:30 UTC = 03:00 IST on the 14th, 02:59 IST is 21:29 UTC the day before
    expect(activeDateFor('Asia/Kolkata', new Date('2026-12-13T21:29:00Z'))).toBe('2026-12-13')
    expect(activeDateFor('Asia/Kolkata', new Date('2026-12-13T21:30:00Z'))).toBe('2026-12-14')
  })
  it('follows the user’s timezone', () => {
    const t = new Date('2026-12-14T03:00:00Z')
    expect(activeDateFor('Asia/Kolkata', t)).toBe('2026-12-14') // 08:30
    expect(activeDateFor('America/New_York', t)).toBe('2026-12-13') // 22:00 the day before
    expect(activeDateFor('Not/AZone', t)).toBe('2026-12-14') // falls back to IST
  })
})

describe('streaks', () => {
  it('counts back from today, or from yesterday if today isn’t done yet', () => {
    expect(streakFromDates(['2026-12-12', '2026-12-13', '2026-12-14'], '2026-12-14')).toBe(3)
    expect(streakFromDates(['2026-12-12', '2026-12-13'], '2026-12-14')).toBe(2)
    expect(streakFromDates(['2026-12-11', '2026-12-13'], '2026-12-14')).toBe(1)
    expect(streakFromDates(['2026-12-10'], '2026-12-14')).toBe(0)
    expect(streakFromDates(['2025-12-31', '2026-01-01'], '2026-01-01')).toBe(2)
  })
  it('shows a broken streak as 0', () => {
    const now = new Date('2026-12-14T12:00:00Z')
    expect(displayStreak(4, '2026-12-13', now)).toBe(4)
    expect(displayStreak(4, '2026-12-11', now)).toBe(0)
  })
})

it('respects task date windows', () => {
  expect(isWithinWindow('2026-12-14', null, null)).toBe(true)
  expect(isWithinWindow('2026-12-14', '2026-12-15', null)).toBe(false)
  expect(isWithinWindow('2026-12-14', '2026-12-01', '2026-12-13')).toBe(false)
})

it('finds the badge tier for a Rajipo total', () => {
  const stages = [1000, 5000, 10000]
  expect(tierIndex(999, stages)).toBe(-1)
  expect(tierIndex(1000, stages)).toBe(0)
  expect(tierIndex(7000, stages)).toBe(1)
  expect(tierIndex(99999, stages)).toBe(2)
})

it('escapes LIKE wildcards', () => {
  expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\')
})

describe('security helpers', () => {
  it('accepts only the uploader’s own photo path, in the exact upload shape', () => {
    expect(isOwnPhotoPath('u1', 'guns/u1/1700000000000-ab12cd34.jpg')).toBe(true)
    expect(isOwnPhotoPath('u1', 'guns/u2/1700000000000-ab12cd34.jpg')).toBe(false)
    expect(isOwnPhotoPath('u1', 'guns/u1/../u2/1700000000000-ab12cd34.jpg')).toBe(false)
    expect(isOwnPhotoPath('u1', 'guns/u1/1700000000000-ab12cd34.svg')).toBe(false)
  })
  it('only redirects to same-site paths', () => {
    expect(safeRedirectPath('/feed?x=1')).toBe('/feed?x=1')
    expect(safeRedirectPath(null)).toBe('/')
    expect(safeRedirectPath('https://evil.example')).toBe('/')
    expect(safeRedirectPath('//evil.example')).toBe('/')
    expect(safeRedirectPath('/\\evil.example')).toBe('/')
    expect(safeRedirectPath('/\t/evil.example')).toBe('/')
  })
  it('allows one timezone change per day', () => {
    const now = new Date('2026-12-31T12:00:00Z')
    expect(canChangeTimezone(null, now)).toBe(true)
    expect(canChangeTimezone('2026-12-31T00:00:00Z', now)).toBe(false)
    expect(canChangeTimezone('2026-12-30T11:00:00Z', now)).toBe(true)
  })
})

describe('sign-out and upload limits', () => {
  it('keeps only unexpired revoked sessions and adds the new one', () => {
    expect(addRevokedSession(['100:old', '300:live'], '400:new', 200)).toEqual(['300:live', '400:new'])
    expect(addRevokedSession(undefined, '400:new', 200)).toEqual(['400:new'])
  })
  it('caps uploads per day and resets the next day', () => {
    expect(nextUploadCount(undefined, undefined, '2027-01-01', 2)).toBe(1)
    expect(nextUploadCount('2027-01-01', 1, '2027-01-01', 2)).toBe(2)
    expect(nextUploadCount('2027-01-01', 2, '2027-01-01', 2)).toBeNull()
    expect(nextUploadCount('2026-12-31', 2, '2027-01-01', 2)).toBe(1)
  })
})
