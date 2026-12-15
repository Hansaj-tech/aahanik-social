import 'server-only'
import { sql } from 'drizzle-orm'
import { db } from '@/db'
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

/**
 * Kshetra leaderboard by Rajipo. Members see their own Kshetra; Kshetra admins
 * and app admins may look at Kshetras they moderate.
 */
export async function getLeaderboard(actor: Actor, kshetra: string, monthStart: string): Promise<LeaderboardView> {
  const target = kshetra === actor.kshetra || canModerate(actor, kshetra) ? kshetra : actor.kshetra
  const result = await db.execute<{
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
  }>(sql`
    select u.id, u.username, u.display_name, u.avatar_url, u.rajipo as lifetime,
           u.streak, u.last_submitted_date::text,
           coalesce(m.points, 0)::int as monthly,
           coalesce(m.tasks, 0)::int as tasks_month,
           coalesce(a.tasks, 0)::int as tasks_all,
           coalesce(pm.days, 0)::int as perfect_month,
           coalesce(pa.days, 0)::int as perfect_all
    from users u
    left join (
      select user_id, sum(points) as points, count(*) as tasks
      from activity_logs where date >= ${monthStart}::date group by user_id
    ) m on m.user_id = u.id
    left join (select user_id, count(*) as tasks from activity_logs group by user_id) a on a.user_id = u.id
    left join (
      select user_id, count(*) as days from perfect_days where date >= ${monthStart}::date group by user_id
    ) pm on pm.user_id = u.id
    left join (select user_id, count(*) as days from perfect_days group by user_id) pa on pa.user_id = u.id
    where u.kshetra = ${target}
  `)
  const rows = result.rows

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
