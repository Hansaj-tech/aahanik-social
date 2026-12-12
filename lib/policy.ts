// Pure authorization + business rules. No I/O, so they are unit-testable and
// shared by every Data Access Layer function.

import { POINTS_PER_TASK, TASK_NAMES } from './constants'

export type Role = 'member' | 'kshetra_admin' | 'admin'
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

/** Can this actor approve/reject guns, or read daily logs, for users in `kshetra`? */
export function canModerate(actor: Actor, kshetra: string): boolean {
  if (actor.role === 'admin') return true
  return actor.role === 'kshetra_admin' && actor.adminKshetras.includes(kshetra)
}

/** Kshetras this actor moderates; null means all. */
export function moderatedKshetras(actor: Actor): string[] | null {
  if (actor.role === 'admin') return null
  if (actor.role === 'kshetra_admin') return actor.adminKshetras
  return []
}

export interface GunAccess {
  authorId: string
  subjectId: string
  kshetra: string
  status: GunStatus
}

export function canViewGun(actor: Actor, gun: GunAccess): boolean {
  if (gun.status === 'approved') return true
  if (actor.id === gun.authorId || actor.id === gun.subjectId) return true
  return canModerate(actor, gun.kshetra)
}

/** Only the person a gun is about may hide/unhide it from public view. */
export function canHideGun(actor: Actor, gun: GunAccess): boolean {
  return actor.id === gun.subjectId && (gun.status === 'approved' || gun.status === 'hidden')
}

// ---------- Daily Aahanik ----------

function addDays(dateKey: string, delta: number): string {
  const d = new Date(`${dateKey}T00:00:00Z`)
  d.setUTCDate(d.getUTCDate() + delta)
  return d.toISOString().slice(0, 10)
}

export function utcDateKey(d: Date): string {
  return d.toISOString().slice(0, 10)
}

/**
 * The client tells us its local date. Accept it only if it is "today" in some
 * real timezone (UTC-12 … UTC+14), so nobody can back- or forward-date a log.
 */
export function isPlausibleToday(dateKey: string, now: Date = new Date()): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateKey)) return false
  const earliest = utcDateKey(new Date(now.getTime() - 12 * 3600_000))
  const latest = utcDateKey(new Date(now.getTime() + 14 * 3600_000))
  return dateKey >= earliest && dateKey <= latest
}

export interface SubmissionResult {
  points: number
  streak: number
}

/**
 * Server-side scoring. Streak grows only when every task is done AND the
 * previous full submission was the day before; otherwise it restarts.
 */
export function scoreSubmission(
  tasks: Record<string, boolean>,
  date: string,
  prev: { streak: number; lastSubmittedDate: string | null },
): SubmissionResult {
  const done = TASK_NAMES.filter((t) => tasks[t] === true).length
  const points = done * POINTS_PER_TASK
  const allDone = done === TASK_NAMES.length
  if (!allDone) return { points, streak: 0 }
  const continues = prev.lastSubmittedDate !== null && addDays(prev.lastSubmittedDate, 1) === date
  return { points, streak: continues ? prev.streak + 1 : 1 }
}

/** Streak shown publicly: if the user skipped a day since their last full submission, it is broken. */
export function displayStreak(streak: number, lastSubmittedDate: string | null, now: Date = new Date()): number {
  if (!lastSubmittedDate || streak === 0) return 0
  // Allow "yesterday" in the earliest timezone so streaks don't flicker before the user's day starts.
  const earliestToday = utcDateKey(new Date(now.getTime() - 12 * 3600_000))
  return addDays(lastSubmittedDate, 1) >= earliestToday ? streak : 0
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
