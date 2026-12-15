import 'server-only'
import { and, eq, gte, ilike, inArray, or, sql } from 'drizzle-orm'
import { db, schema } from '@/db'
import { canModerate, moderatedKshetras, escapeLike, activeDateFor, addDays, type Actor } from '@/lib/policy'

const { users, activities, activityLogs } = schema

export interface LogMember {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  kshetra: string
}

/** Members a Kshetra admin may inspect: their own Kshetras, or everyone for an app admin. */
export async function searchMembers(actor: Actor, q: string): Promise<LogMember[]> {
  const scope = moderatedKshetras(actor)
  if (scope !== null && scope.length === 0) return []
  const term = escapeLike(q.trim().replace(/^@/, '').toLowerCase())
  if (term.length < 1) return []
  const rows = await db
    .select({ id: users.id, username: users.username, displayName: users.displayName, avatarUrl: users.avatarUrl, kshetra: users.kshetra })
    .from(users)
    .where(and(scope ? inArray(users.kshetra, scope) : undefined, or(ilike(users.username, `${term}%`), ilike(users.displayName, `%${term}%`))))
    .orderBy(sql`${users.username} ilike ${term + '%'} desc`, users.username)
    .limit(8)
  return rows
}

export interface DailyLogDay {
  date: string
  items: { name: string; points: number }[]
  total: number
}

export async function getMemberLogs(actor: Actor, username: string, days = 30): Promise<{ member: LogMember; days: DailyLogDay[] } | null> {
  const [member] = await db
    .select({ id: users.id, username: users.username, displayName: users.displayName, avatarUrl: users.avatarUrl, kshetra: users.kshetra })
    .from(users)
    .where(eq(users.username, username))
    .limit(1)
  if (!member) return null
  if (!canModerate(actor, member.kshetra)) throw new Error('Not authorized')

  const since = addDays(activeDateFor('Asia/Kolkata'), -(days - 1))
  const rows = await db
    .select({ date: activityLogs.date, name: activities.name, points: activityLogs.points })
    .from(activityLogs)
    .innerJoin(activities, eq(activities.id, activityLogs.activityId))
    .where(and(eq(activityLogs.userId, member.id), gte(activityLogs.date, since)))
    .orderBy(activityLogs.date)

  const byDate = new Map<string, { name: string; points: number }[]>()
  for (const r of rows) {
    if (!byDate.has(r.date)) byDate.set(r.date, [])
    byDate.get(r.date)!.push({ name: r.name, points: r.points })
  }
  const daysOut: DailyLogDay[] = Array.from({ length: days }, (_, i) => {
    const date = addDays(since, i)
    const items = byDate.get(date) ?? []
    return { date, items, total: items.reduce((n, it) => n + it.points, 0) }
  }).reverse()

  return { member, days: daysOut }
}
