import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type Role, type UserDoc } from '@/db'
import { canModerate, moderatedKshetras, activeDateFor, addDays, displayStreak, type Actor } from '@/lib/policy'
import { monthKey } from '@/lib/rajipo-period'

export interface LogMember {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
  kshetra: string
  role: Role
  rajipo: number
  streak: number
  longestStreak: number
  daysLoggedCount: number
  perfectDaysCount: number
}

function toMember(u: UserDoc): LogMember {
  return {
    id: u.uid,
    username: u.username,
    displayName: u.displayName,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    kshetra: u.kshetra,
    role: u.role,
    rajipo: u.rajipo,
    streak: displayStreak(u.streak, u.lastSubmittedDate),
    longestStreak: u.longestStreak,
    daysLoggedCount: u.daysLoggedCount,
    perfectDaysCount: u.perfectDaysCount,
  }
}

/** Every member a Kshetra admin may inspect: their own Kshetras, or everyone for an app admin.
 * Filtering, search, and sorting all happen client-side once fetched — a small admin tool, not
 * a paginated listing. */
export async function listMembers(actor: Actor): Promise<LogMember[]> {
  const scope = moderatedKshetras(actor)
  if (scope !== null && scope.length === 0) return []
  let query = adminDb().collection(COL.users) as FirebaseFirestore.Query
  if (scope) query = query.where('kshetra', 'in', scope.slice(0, 10))
  const snap = await query.get()
  return snap.docs.map((d) => toMember(d.data() as UserDoc)).sort((a, b) => b.rajipo - a.rajipo)
}


export interface KshetraReportRow {
  kshetra: string
  members: number
  totalRajipo: number
  gunsWritten: number
  activeRate: number // fraction of members currently on a streak (ticked today or yesterday)
}

/** Per-Kshetra rollup for the admin "Report" tab — built from the same member list the Users
 * directory already fetches, so it needs no new collection or denormalized counters. gunsWritten
 * counts every ગુણ a member authored, any status — it's an activity count, not a moderation one. */
export async function getKshetraReport(actor: Actor): Promise<KshetraReportRow[]> {
  const [members, gunsSnap] = await Promise.all([listMembers(actor), adminDb().collection(COL.guns).select('authorId').get()])
  const gunsByAuthor = new Map<string, number>()
  for (const d of gunsSnap.docs) {
    const authorId = (d.data() as { authorId: string }).authorId
    gunsByAuthor.set(authorId, (gunsByAuthor.get(authorId) ?? 0) + 1)
  }
  const byKshetra = new Map<string, LogMember[]>()
  for (const m of members) {
    const list = byKshetra.get(m.kshetra)
    if (list) list.push(m)
    else byKshetra.set(m.kshetra, [m])
  }
  return [...byKshetra.entries()]
    .map(([kshetra, ms]) => ({
      kshetra,
      members: ms.length,
      totalRajipo: ms.reduce((n, m) => n + m.rajipo, 0),
      gunsWritten: ms.reduce((n, m) => n + (gunsByAuthor.get(m.id) ?? 0), 0),
      activeRate: ms.filter((m) => m.streak > 0).length / ms.length,
    }))
    .sort((a, b) => b.totalRajipo - a.totalRajipo)
}

export interface DailyLogDay {
  date: string
  items: { name: string; points: number }[]
  /** Reported as "No Aahanik". */
  none: boolean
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

  const noneOn = new Set<string>()
  const byDate = new Map<string, { name: string; points: number }[]>()
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    const items = Object.entries(log.activities).map(([id, a]) => ({ name: nameById.get(id) ?? id, points: a.points }))
    byDate.set(log.date, items)
    if (log.none) noneOn.add(log.date)
  }
  const daysOut: DailyLogDay[] = Array.from({ length: days }, (_, i) => {
    const date = addDays(since, i)
    const items = byDate.get(date) ?? []
    return { date, items, none: noneOn.has(date), total: items.reduce((n, it) => n + it.points, 0) }
  }).reverse()

  return { member, days: daysOut }
}

export interface ActivityStat {
  id: string
  name: string
  kind: 'main' | 'bonus'
  done: number
  /** Days logged in this period — the denominator, not days-in-the-period (a day with nothing ticked isn't counted against the member). */
  total: number
}

/**
 * How often a member did each task, this month or over their whole history —
 * the admin equivalent of their own Monthly report, for a Kshetra admin to see
 * at a glance who might need encouragement.
 */
export async function getMemberBreakdown(actor: Actor, username: string, period: 'month' | 'lifetime'): Promise<{ member: LogMember; totalDays: number; main: ActivityStat[]; bonus: ActivityStat[] } | null> {
  const memberSnap = await adminDb().collection(COL.users).where('usernameLower', '==', username.toLowerCase()).limit(1).get()
  const memberDoc = memberSnap.docs[0]
  if (!memberDoc) return null
  const u = memberDoc.data() as UserDoc
  if (!canModerate(actor, u.kshetra)) throw new Error('Not authorized')
  const member = toMember(u)

  const mk = monthKey(activeDateFor('Asia/Kolkata'))
  const sameMonth = u.monthlyRajipoMonth === mk
  const totalDays = period === 'month' ? (sameMonth ? u.monthlyDaysLoggedCount : 0) : u.daysLoggedCount

  let logsQuery = memberDoc.ref.collection(SUBCOL.activityLogs) as FirebaseFirestore.Query
  if (period === 'month') logsQuery = logsQuery.where('date', '>=', `${mk}-01`)
  const [logsSnap, actsSnap] = await Promise.all([logsQuery.get(), adminDb().collection(COL.activities).get()])

  const doneById = new Map<string, number>()
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    for (const activityId of Object.keys(log.activities)) {
      doneById.set(activityId, (doneById.get(activityId) ?? 0) + 1)
    }
  }

  const acts = actsSnap.docs.map((d) => d.data() as ActivityDoc).sort((a, b) => a.order - b.order)
  const stat = (a: ActivityDoc): ActivityStat => ({ id: a.id, name: a.name, kind: a.kind, done: doneById.get(a.id) ?? 0, total: totalDays })

  return {
    member,
    totalDays,
    main: acts.filter((a) => a.kind === 'main').map(stat),
    bonus: acts.filter((a) => a.kind === 'bonus').map(stat),
  }
}
