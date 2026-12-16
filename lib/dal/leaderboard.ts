import 'server-only'
import { adminDb, COL, type UserDoc } from '@/db'
import { activeDateFor, canModerate, displayStreak, moderatedKshetras, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { KSHETRAS } from '@/lib/constants'

export interface LeaderRow {
  rank: number
  username: string
  displayName: string
  avatarUrl: string | null
  points: number
  tasks: number
  /** 100%-days (every main task done), for the same period as `points`. Ranked before points. */
  perfectDays: number
  streak: number
  isMe: boolean
}

export interface LeaderboardView {
  kshetra: string
  monthly: { top: LeaderRow[]; me: LeaderRow | null }
  lifetime: { top: LeaderRow[]; me: LeaderRow | null }
}

const TOP = 10

interface Row {
  id: string
  username: string
  display_name: string
  avatar_url: string | null
  lifetime: number
  monthly: number
  tasks_all: number
  tasks_month: number
  perfect_all: number
  perfect_month: number
  streak: number
  last_submitted_date: string | null
}

/**
 * Kshetra leaderboard by Rajipo. Members see their own Kshetra; Kshetra admins
 * and app admins may look at Kshetras they moderate.
 *
 * Firestore has no server-side join/group-by, so instead of a per-member fan-out
 * of subcollection queries, the monthly/lifetime totals are read straight off each
 * user doc's denormalized counters (rajipo/monthlyRajipo, daysLoggedCount/
 * monthlyDaysLoggedCount, perfectDaysCount/monthlyPerfectDaysCount — all maintained
 * transactionally in lib/dal/tracker.ts's setActivity). One query for the whole
 * Kshetra, however many members it has.
 */
export async function getLeaderboard(actor: Actor, kshetra: string, monthStart: string): Promise<LeaderboardView> {
  const target = kshetra === actor.kshetra || canModerate(actor, kshetra) ? kshetra : actor.kshetra
  const usersSnap = await adminDb().collection(COL.users).where('kshetra', '==', target).get()
  const mk = monthKey(monthStart)

  const rows: Row[] = usersSnap.docs.map((d) => {
    const u = d.data() as UserDoc
    const sameMonth = u.monthlyRajipoMonth === mk
    return {
      id: u.uid,
      username: u.username,
      display_name: u.displayName,
      avatar_url: u.avatarUrl,
      lifetime: u.rajipo,
      streak: u.streak,
      last_submitted_date: u.lastSubmittedDate,
      monthly: sameMonth ? u.monthlyRajipo : 0,
      tasks_month: sameMonth ? u.monthlyDaysLoggedCount : 0,
      tasks_all: u.daysLoggedCount,
      perfect_month: sameMonth ? u.monthlyPerfectDaysCount : 0,
      perfect_all: u.perfectDaysCount,
    }
  })

  const rank = (key: 'monthly' | 'lifetime') => {
    const perfectKey = key === 'monthly' ? 'perfect_month' : 'perfect_all'
    // Perfect-days count decides rank before raw points — a perfect-day streak
    // can't be outranked by someone who skipped a main task but did lots of
    // bonus tasks. Alphabetical order only breaks display order among ties
    // that remain, never the rank *number* shown.
    const sorted = [...rows].sort(
      (a, b) => b[perfectKey] - a[perfectKey] || b[key] - a[key] || a.display_name.localeCompare(b.display_name),
    )
    let currentRank = 0
    let prevTieKey: string | null = null
    const mapped: LeaderRow[] = sorted.map((r, i) => {
      const tieKey = `${r[perfectKey]}:${r[key]}`
      if (prevTieKey === null || tieKey !== prevTieKey) currentRank = i + 1
      prevTieKey = tieKey
      return {
        rank: currentRank,
        username: r.username,
        displayName: r.display_name,
        avatarUrl: r.avatar_url,
        points: r[key],
        tasks: key === 'monthly' ? r.tasks_month : r.tasks_all,
        perfectDays: r[perfectKey],
        streak: displayStreak(r.streak, r.last_submitted_date),
        isMe: r.id === actor.id,
      }
    })
    const me = mapped.find((r) => r.isMe) ?? null
    return { top: mapped.slice(0, TOP), me: me && me.rank > TOP ? me : null }
  }
  return { kshetra: target, monthly: rank('monthly'), lifetime: rank('lifetime') }
}

export interface DigestRow {
  username: string
  displayName: string
  avatarUrl: string | null
  points: number
}

/**
 * Top 3 by this week's Rajipo, per Kshetra — a read-only snapshot for admins to
 * glance at or share, distinct from the personalized weekly-recap push notification.
 * An app admin sees every Kshetra; a Kshetra admin sees only the ones they moderate.
 */
export async function getWeeklyDigest(actor: Actor): Promise<{ kshetra: string; top: DigestRow[] }[]> {
  const scope = moderatedKshetras(actor)
  if (scope !== null && scope.length === 0) return []
  let query = adminDb().collection(COL.users) as FirebaseFirestore.Query
  if (scope) query = query.where('kshetra', 'in', scope.slice(0, 10))
  const snap = await query.get()
  const wk = weekKey(activeDateFor('Asia/Kolkata'))

  const byKshetra = new Map<string, DigestRow[]>()
  for (const doc of snap.docs) {
    const u = doc.data() as UserDoc
    if (!u.kshetra) continue
    const points = u.weeklyRajipoWeek === wk ? u.weeklyRajipo : 0
    const list = byKshetra.get(u.kshetra) ?? []
    list.push({ username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl, points })
    byKshetra.set(u.kshetra, list)
  }

  const order = new Map(KSHETRAS.map((k, i) => [k as string, i]))
  return [...byKshetra.entries()]
    .map(([kshetra, rows]) => ({ kshetra, top: rows.sort((a, b) => b.points - a.points).slice(0, 3) }))
    .sort((a, b) => (order.get(a.kshetra) ?? 99) - (order.get(b.kshetra) ?? 99))
}
