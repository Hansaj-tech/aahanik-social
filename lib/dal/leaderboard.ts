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
    streak: number
    last_submitted_date: string | null
  }>(sql`
    select u.id, u.username, u.display_name, u.avatar_url, u.rajipo as lifetime,
           u.streak, u.last_submitted_date::text,
           coalesce(m.points, 0)::int as monthly,
           coalesce(m.tasks, 0)::int as tasks_month,
           coalesce(a.tasks, 0)::int as tasks_all
    from users u
    left join (
      select user_id, sum(points) as points, count(*) as tasks
      from activity_logs where date >= ${monthStart}::date group by user_id
    ) m on m.user_id = u.id
    left join (select user_id, count(*) as tasks from activity_logs group by user_id) a on a.user_id = u.id
    where u.kshetra = ${target}
  `)
  const rows = result.rows

  const rank = (key: 'monthly' | 'lifetime') => {
    const sorted = [...rows].sort((a, b) => b[key] - a[key] || a.display_name.localeCompare(b.display_name))
    const mapped: LeaderRow[] = sorted.map((r, i) => ({
      rank: i + 1,
      username: r.username,
      displayName: r.display_name,
      avatarUrl: r.avatar_url,
      points: r[key],
      tasks: key === 'monthly' ? r.tasks_month : r.tasks_all,
      streak: displayStreak(r.streak, r.last_submitted_date),
      isMe: r.id === actor.id,
    }))
    const me = mapped.find((r) => r.isMe) ?? null
    return { top: mapped.slice(0, TOP), me: me && me.rank > TOP ? me : null }
  }
  return { kshetra: target, monthly: rank('monthly'), lifetime: rank('lifetime') }
}
