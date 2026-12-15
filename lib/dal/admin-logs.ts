import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type UserDoc } from '@/db'
import { canModerate, moderatedKshetras, escapeLike, activeDateFor, addDays, type Actor } from '@/lib/policy'

export interface LogMember {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  kshetra: string
}

function toMember(u: UserDoc): LogMember {
  return { id: u.uid, username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl, kshetra: u.kshetra }
}

/** Members a Kshetra admin may inspect: their own Kshetras, or everyone for an app admin.
 * Prefix match only (Firestore has no ILIKE substring equivalent — see lib/dal/users.ts's searchUsers). */
export async function searchMembers(actor: Actor, q: string): Promise<LogMember[]> {
  const scope = moderatedKshetras(actor)
  if (scope !== null && scope.length === 0) return []
  const term = escapeLike(q.trim().replace(/^@/, '').toLowerCase())
  if (term.length < 1) return []
  const end = term.slice(0, -1) + String.fromCharCode(term.charCodeAt(term.length - 1) + 1)

  async function run(field: 'usernameLower' | 'displayNameLower') {
    let query = adminDb().collection(COL.users).where(field, '>=', term).where(field, '<', end) as FirebaseFirestore.Query
    if (scope) query = query.where('kshetra', 'in', scope.slice(0, 10))
    return (await query.limit(8).get()).docs
  }
  const [byUsername, byName] = await Promise.all([run('usernameLower'), run('displayNameLower')])
  const seen = new Map<string, LogMember>()
  for (const d of [...byUsername, ...byName]) {
    const u = d.data() as UserDoc
    if (!seen.has(u.uid)) seen.set(u.uid, toMember(u))
  }
  return [...seen.values()].slice(0, 8)
}

export interface DailyLogDay {
  date: string
  items: { name: string; points: number }[]
  total: number
}

export async function getMemberLogs(actor: Actor, username: string, days = 30): Promise<{ member: LogMember; days: DailyLogDay[] } | null> {
  const memberSnap = await adminDb().collection(COL.users).where('usernameLower', '==', username.toLowerCase()).limit(1).get()
  const memberDoc = memberSnap.docs[0]
  if (!memberDoc) return null
  const u = memberDoc.data() as UserDoc
  if (!canModerate(actor, u.kshetra)) throw new Error('Not authorized')
  const member = toMember(u)

  const since = addDays(activeDateFor('Asia/Kolkata'), -(days - 1))
  const [logsSnap, actsSnap] = await Promise.all([
    memberDoc.ref.collection(SUBCOL.activityLogs).where('date', '>=', since).get(),
    adminDb().collection(COL.activities).get(),
  ])
  const nameById = new Map(actsSnap.docs.map((d) => [d.id, (d.data() as ActivityDoc).name]))

  const byDate = new Map<string, { name: string; points: number }[]>()
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    const items = Object.entries(log.activities).map(([id, a]) => ({ name: nameById.get(id) ?? id, points: a.points }))
    byDate.set(log.date, items)
  }
  const daysOut: DailyLogDay[] = Array.from({ length: days }, (_, i) => {
    const date = addDays(since, i)
    const items = byDate.get(date) ?? []
    return { date, items, total: items.reduce((n, it) => n + it.points, 0) }
  }).reverse()

  return { member, days: daysOut }
}
