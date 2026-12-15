import 'server-only'
import { AggregateField } from 'firebase-admin/firestore'
import { adminDb, COL, SUBCOL, type UserDoc } from '@/db'
import { canModerate, displayStreak, type Actor } from '@/lib/policy'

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
 * Firestore has no server-side join/group-by, so each member's monthly/lifetime
 * totals are computed with per-user aggregate queries (count/sum — billed as
 * one read each regardless of matched rows) rather than one grouped SQL query.
 * Fine at Kshetra scale (tens of members); would need a scheduled rollup if a
 * Kshetra ever grew to thousands.
 */
export async function getLeaderboard(actor: Actor, kshetra: string, monthStart: string): Promise<LeaderboardView> {
  const target = kshetra === actor.kshetra || canModerate(actor, kshetra) ? kshetra : actor.kshetra
  const usersSnap = await adminDb().collection(COL.users).where('kshetra', '==', target).get()

  const rows: Row[] = await Promise.all(
    usersSnap.docs.map(async (d) => {
      const u = d.data() as UserDoc
      const logsCol = d.ref.collection(SUBCOL.activityLogs)
      const perfectCol = d.ref.collection(SUBCOL.perfectDays)
      const [tasksAll, perfectAll, monthAgg, perfectMonth] = await Promise.all([
        logsCol.count().get(),
        perfectCol.count().get(),
        logsCol.where('date', '>=', monthStart).aggregate({ points: AggregateField.sum('totalPoints'), tasks: AggregateField.count() }).get(),
        perfectCol.where('date', '>=', monthStart).count().get(),
      ])
      return {
        id: u.uid,
        username: u.username,
        display_name: u.displayName,
        avatar_url: u.avatarUrl,
        lifetime: u.rajipo,
        streak: u.streak,
        last_submitted_date: u.lastSubmittedDate,
        monthly: monthAgg.data().points ?? 0,
        tasks_month: monthAgg.data().tasks,
        tasks_all: tasksAll.data().count,
        perfect_month: perfectMonth.data().count,
        perfect_all: perfectAll.data().count,
      }
    }),
  )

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
