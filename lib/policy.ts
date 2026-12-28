// Pure authorization + business rules. No I/O, so they are unit-testable and
// shared by every Data Access Layer function.

import { DAY_START_HOUR } from './constants'

export type Role = 'member' | 'kshetra_admin' | 'admin' | 'superadmin'
export type GunStatus = 'pending' | 'approved' | 'rejected' | 'hidden'

export interface Actor {
  id: string
  role: Role
  kshetra: string
  adminKshetras: string[]
}

/** True for both app-admin tiers: ordinary admins and the superadmin. Everywhere
 * an app admin can act, a superadmin can too — superadmin is a superset, not a
 * separate track. */
export function isAppAdmin(actor: Actor): boolean {
  return actor.role === 'admin' || actor.role === 'superadmin'
}

/** The superadmin tier: can do everything an app admin can, plus appoint/demote
 * other app admins and superadmins (lib/dal/users.ts's setRole), and gun themself
 * (lib/dal/guns.ts's createGun). */
export function isSuperAdmin(actor: Actor): boolean {
  return actor.role === 'superadmin'
}

/** Can this actor approve/reject guns, or read daily logs, for users in `kshetra`? */
export function canModerate(actor: Actor, kshetra: string): boolean {
  if (isAppAdmin(actor)) return true
  return actor.role === 'kshetra_admin' && actor.adminKshetras.includes(kshetra)
}

/** Kshetras this actor moderates; null means all. */
export function moderatedKshetras(actor: Actor): string[] | null {
  if (isAppAdmin(actor)) return null
  if (actor.role === 'kshetra_admin') return actor.adminKshetras
  return []
}

export interface GunAccess {
  authorId: string
  subjectIds: string[]
  kshetra: string
  status: GunStatus
}

export function canViewGun(actor: Actor, gun: GunAccess): boolean {
  if (gun.status === 'approved') return true
  if (actor.id === gun.authorId || gun.subjectIds.includes(actor.id)) return true
  return canModerate(actor, gun.kshetra)
}

/** Only a person a gun is about may hide/unhide it from public view. */
export function canHideGun(actor: Actor, gun: GunAccess): boolean {
  return gun.subjectIds.includes(actor.id) && (gun.status === 'approved' || gun.status === 'hidden')
}

// ---------- Daily Aahanik ----------

export function addDays(dateKey: string, delta: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

export function isValidTimeZone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz })
    return true
  } catch {
    return false
  }
}

function localParts(tz: string, now: Date): { local: string; hour: number } {
  const zone = isValidTimeZone(tz) ? tz : 'Asia/Kolkata'
  const parts = Object.fromEntries(
    new Intl.DateTimeFormat('en-CA', { timeZone: zone, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', hourCycle: 'h23' })
      .formatToParts(now)
      .map((p) => [p.type, p.value]),
  )
  return { local: `${parts.year}-${parts.month}-${parts.day}`, hour: Number(parts.hour) }
}

/** The user's plain local calendar date, right now — no DAY_START_HOUR grace applied. */
export function localDateFor(tz: string, now: Date = new Date()): string {
  return localParts(tz, now).local
}

/**
 * The day a user is filling in: their local date, except before DAY_START_HOUR
 * (3 AM) it is still the previous day. Computed on the server from the user's
 * saved timezone, so clients never choose the date.
 */
export function activeDateFor(tz: string, now: Date = new Date()): string {
  const { local, hour } = localParts(tz, now)
  return hour < DAY_START_HOUR ? addDays(local, -1) : local
}

/**
 * Consecutive-day streak from a set of completed dates. A streak that ended
 * yesterday is still alive today (you haven't finished today yet).
 */
export function streakFromDates(dates: Iterable<string>, activeDate: string): number {
  const set = new Set(dates)
  let day = set.has(activeDate) ? activeDate : addDays(activeDate, -1)
  let n = 0
  while (set.has(day)) {
    n++
    day = addDays(day, -1)
  }
  return n
}

/** Streak shown publicly: broken if the last day logged is before yesterday (in any timezone). */
export function displayStreak(streak: number, lastCompletedDate: string | null, now: Date = new Date()): number {
  if (!lastCompletedDate || streak === 0) return 0
  // Earliest "active date" anywhere: UTC-12, minus the 6-hour morning grace.
  const earliestActive = utcDateKey(new Date(now.getTime() - (12 + DAY_START_HOUR) * 3600_000))
  return addDays(lastCompletedDate, 1) >= earliestActive ? streak : 0
}

export function isWithinWindow(date: string, start: string | null, end: string | null): boolean {
  if (start && date < start) return false
  if (end && date > end) return false
  return true
}

/** Badge tier index reached for a lifetime Rajipo total, or -1 if none yet. */
export function tierIndex(rajipo: number, stages: number[]): number {
  const sorted = [...stages].sort((a, b) => a - b)
  let idx = -1
  sorted.forEach((m, i) => {
    if (rajipo >= m) idx = i
  })
  return idx
}

// ---------- Feed ----------

/** Reddit-style hot score: praise decays with age. */
export function hotScore(praiseCount: number, approvedAt: Date, now: Date = new Date()): number {
  const hours = Math.max(0, (now.getTime() - approvedAt.getTime()) / 3600_000)
  return praiseCount / Math.pow(hours + 2, 1.5)
}

export const RANGE_INTERVAL: Record<'day' | 'week' | 'month', string> = {
  day: '1 day',
  week: '7 days',
  month: '30 days',
}

/** Escape LIKE/ILIKE wildcards in user search input. */
export function escapeLike(s: string): string {
  return s.replace(/[\\%_]/g, (c) => `\\${c}`)
}
