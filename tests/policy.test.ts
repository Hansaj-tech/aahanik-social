import { describe, expect, it } from 'vitest'
import {
  canHideGun,
  canModerate,
  canViewGun,
  displayStreak,
  escapeLike,
  isPlausibleToday,
  scoreSubmission,
  type Actor,
} from '@/lib/policy'
import { TASK_NAMES } from '@/lib/constants'

const member: Actor = { id: 'm', role: 'member', kshetra: 'K1', adminKshetras: [] }
const k2Admin: Actor = { id: 'k', role: 'kshetra_admin', kshetra: 'K1', adminKshetras: ['K2', 'K3'] }
const admin: Actor = { id: 'a', role: 'admin', kshetra: 'K1', adminKshetras: [] }
const allTasks = Object.fromEntries(TASK_NAMES.map((t) => [t, true]))

describe('moderation', () => {
  it('only admins of the gun Kshetra (or app admins) can moderate', () => {
    expect(canModerate(member, 'K2')).toBe(false)
    expect(canModerate(k2Admin, 'K2')).toBe(true)
    expect(canModerate(k2Admin, 'K1')).toBe(false) // own Kshetra but not administered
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
  it('approved guns are visible to everyone', () => {
    expect(canViewGun(member, { ...gun, status: 'approved' })).toBe(true)
  })
  it('only the subject can hide, and only approved/hidden guns', () => {
    expect(canHideGun({ ...member, id: 'y' }, { ...gun, status: 'approved' })).toBe(true)
    expect(canHideGun({ ...member, id: 'x' }, { ...gun, status: 'approved' })).toBe(false)
    expect(canHideGun(admin, { ...gun, status: 'approved' })).toBe(false)
    expect(canHideGun({ ...member, id: 'y' }, gun)).toBe(false)
  })
})

describe('scoring', () => {
  it('awards 10 per task and ignores unknown task keys', () => {
    expect(scoreSubmission({ 'Morning Aarti': true, Pooja: true, Hacked: true }, '2026-12-12', { streak: 5, lastSubmittedDate: '2026-12-11' })).toEqual({
      points: 20,
      streak: 0,
    })
  })
  it('continues the streak only from yesterday', () => {
    expect(scoreSubmission(allTasks, '2026-12-12', { streak: 5, lastSubmittedDate: '2026-12-11' })).toEqual({ points: 100, streak: 6 })
    expect(scoreSubmission(allTasks, '2026-12-12', { streak: 5, lastSubmittedDate: '2026-12-09' })).toEqual({ points: 100, streak: 1 })
    expect(scoreSubmission(allTasks, '2026-01-01', { streak: 2, lastSubmittedDate: '2025-12-31' }).streak).toBe(3)
  })
  it('displays a broken streak as 0', () => {
    const now = new Date('2026-12-12T12:00:00Z')
    expect(displayStreak(4, '2026-12-11', now)).toBe(4)
    expect(displayStreak(4, '2026-12-12', now)).toBe(4)
    expect(displayStreak(4, '2026-12-09', now)).toBe(0)
  })
})

describe('date guard', () => {
  const now = new Date('2026-12-12T12:00:00Z')
  it('accepts dates that are "today" somewhere on Earth', () => {
    expect(isPlausibleToday('2026-12-12', now)).toBe(true)
    expect(isPlausibleToday('2026-12-13', now)).toBe(true) // UTC+14 is already tomorrow
  })
  it('rejects back- and forward-dating', () => {
    expect(isPlausibleToday('2026-12-10', now)).toBe(false)
    expect(isPlausibleToday('2026-12-14', now)).toBe(false)
    expect(isPlausibleToday('not-a-date', now)).toBe(false)
  })
})

it('escapes LIKE wildcards', () => {
  expect(escapeLike('50%_off\\')).toBe('50\\%\\_off\\\\')
})
