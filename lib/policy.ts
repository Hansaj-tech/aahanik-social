// Pure authorization + business rules. No I/O, so they are unit-testable and
// shared by every Data Access Layer function.

import { DAY_START_HOUR } from './constants'

/**
 * Each role can do everything the one before it can.
 * member: their own Aahanik, and writing ગુણ.
 * kshetra_admin: approve ગુણ or send them back, and see members' data and reports, in the
 * Kshetras they look after.
 * admin: everything, everywhere. Shown as "Super admin".
 */
export type Role = 'member' | 'kshetra_admin' | 'admin'
export const ROLE_LABEL: Record<Role, string> = { member: 'Member', kshetra_admin: 'Kshetra admin', admin: 'Super admin' }
export type GunStatus = 'pending' | 'approved' | 'rejected' | 'hidden'

export interface Actor {
  id: string
  role: Role
  kshetra: string
  adminKshetras: string[]
}

export function isAppAdmin(actor: Actor): boolean {
  return actor.role === 'admin'
}

/** Kshetras this actor moderates, and whose members they may see; null means all. */
export function moderatedKshetras(actor: Actor): string[] | null {
  if (actor.role === 'admin') return null
  return actor.role === 'kshetra_admin' ? actor.adminKshetras : []
}

/** Can this actor approve guns, or send them back, for people in `kshetra`? */
export function canModerate(actor: Actor, kshetra: string): boolean {
  return moderatedKshetras(actor)?.includes(kshetra) ?? true
}

/** Roles that see members' daily logs, totals and reports — the same ones that moderate. */
export const seesMembers = (role: Role) => role === 'kshetra_admin' || role === 'admin'

/** Kshetras whose members this actor can see; null means all. Same scope as moderatedKshetras. */
export function memberKshetras(actor: Actor): string[] | null {
  return moderatedKshetras(actor)
}

export function canSeeMembers(actor: Actor, kshetra: string): boolean {
  return canModerate(actor, kshetra)
}

export interface GunAccess {
  authorId: string
  subjectId: string | null
  kshetra: string
  status: GunStatus
}

/** Until it is approved, a gun is between its writer and the moderators. The person it is about
 * can't see it, or learn that it was rejected, even if they are a moderator themselves. */
export function canViewGun(actor: Actor, gun: GunAccess): boolean {
  if (gun.status === 'approved') return true
  if (actor.id === gun.authorId) return true
  if (actor.id === gun.subjectId) return gun.status === 'hidden'
  return canModerate(actor, gun.kshetra)
}

/** Only the person a gun is about may hide/unhide it from public view. */
export function canHideGun(actor: Actor, gun: GunAccess): boolean {
  return actor.id === gun.subjectId && (gun.status === 'approved' || gun.status === 'hidden')
}

/** Only the ગુણ's own author may edit its text or delete it outright — same as any other post. */
export function canEditGun(actor: Actor, gun: GunAccess): boolean {
  return actor.id === gun.authorId
}

/** A photo path is only accepted in the exact shape lib/dal/uploads.ts writes, under the actor's own uid — no `..` or other tricks. */
export function isOwnPhotoPath(actorId: string, path: string): boolean {
  const m = /^guns\/([A-Za-z0-9_-]+)\/\d+-[0-9a-f]{8}\.(jpg|png|webp|heic|heif)$/.exec(path)
  return !!m && m[1] === actorId
}

/** Post-sign-in redirect target: same-site paths only, never another origin (`//x`, `https://x`).
 * Backslashes and control chars are refused too: browsers treat `\\` as `/` and strip tabs/newlines, so `/\t/x` becomes `//x`. */
export function safeRedirectPath(raw: string | null): string {
  return raw && raw.startsWith('/') && !raw.startsWith('//') && !/[\\\x00-\x1f]/.test(raw) ? raw : '/'
}

/** Timezone can change at most once per day, so it can't be flipped back and forth to tick extra dates. */
export const TIMEZONE_CHANGE_COOLDOWN_MS = 24 * 3600_000
export function canChangeTimezone(changedAt: string | null | undefined, now: Date = new Date()): boolean {
  return !changedAt || now.getTime() - new Date(changedAt).getTime() >= TIMEZONE_CHANGE_COOLDOWN_MS
}

/** Signed-out session cookies, stored as `${expSeconds}:${sha256}` on the user doc. Drops entries
 * whose cookie has expired anyway (so the list stays short) and adds the new one. */
export function addRevokedSession(list: string[] | undefined, entry: string, nowSec: number): string[] {
  return [...(list ?? []).filter((e) => Number(e.split(':')[0]) > nowSec), entry]
}

export const DAILY_UPLOAD_LIMIT = 30
/** Today's upload count after one more upload, or null once the daily cap is reached. */
export function nextUploadCount(day: string | undefined, count: number | undefined, today: string, limit = DAILY_UPLOAD_LIMIT): number | null {
  const used = day === today ? (count ?? 0) : 0
  return used >= limit ? null : used + 1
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

/** The most days in a row anywhere in a set of dates. */
export function longestRun(dates: Iterable<string>): number {
  let best = 0
  let run = 0
  let prev = ''
  for (const d of [...new Set(dates)].sort()) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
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
