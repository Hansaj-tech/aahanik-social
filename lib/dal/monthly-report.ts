import 'server-only'
import { and, eq, gte, lte } from 'drizzle-orm'
import { db, schema } from '@/db'
import type { Actor } from '@/lib/policy'

const { users, activities, activityLogs, perfectDays } = schema

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

function longestRun(dates: string[]): number {
  if (dates.length === 0) return 0
  const sorted = [...dates].sort()
  let best = 1
  let run = 1
  for (let i = 1; i < sorted.length; i++) {
    const prev = new Date(`${sorted[i - 1]}T00:00:00Z`)
    const cur = new Date(`${sorted[i]}T00:00:00Z`)
    const diffDays = Math.round((cur.getTime() - prev.getTime()) / 86_400_000)
    run = diffDays === 1 ? run + 1 : 1
    best = Math.max(best, run)
  }
  return best
}

export interface MonthlyReportData {
  month: string
  displayName: string
  kshetra: string
  daysInMonth: number
  firstWeekday: number
  totalPoints: number
  perfectDays: number
  bestStreak: number
  avgCompletion: number
  heat: number[] // 1 entry per day of the month, 0..1 completion of that day's main tasks
  activityRows: { name: string; done: number }[]
  bonusRows: { name: string; done: number; points: number }[]
  bonusTotal: number
}

/** Everything needed to render a member's monthly PDF, for the month `monthKey` ('YYYY-MM'). */
export async function getMonthlyReportData(actor: Actor, monthKey: string): Promise<MonthlyReportData> {
  const [year, month] = monthKey.split('-').map(Number)
  const start = `${monthKey}-01`
  const nDays = daysInMonth(year, month)
  const end = `${monthKey}-${String(nDays).padStart(2, '0')}`

  const [[me], mainTasks, logs, perfect] = await Promise.all([
    db.select({ displayName: users.displayName, kshetra: users.kshetra }).from(users).where(eq(users.id, actor.id)).limit(1),
    db.select({ id: activities.id, name: activities.name, kind: activities.kind }).from(activities).where(eq(activities.active, true)),
    db
      .select({ date: activityLogs.date, points: activityLogs.points, activityId: activityLogs.activityId })
      .from(activityLogs)
      .where(and(eq(activityLogs.userId, actor.id), gte(activityLogs.date, start), lte(activityLogs.date, end))),
    db
      .select({ date: perfectDays.date })
      .from(perfectDays)
      .where(and(eq(perfectDays.userId, actor.id), gte(perfectDays.date, start), lte(perfectDays.date, end))),
  ])

  const mainIds = new Set(mainTasks.filter((a) => a.kind === 'main').map((a) => a.id))

  const doneMainByDate = new Map<string, Set<string>>()
  const doneCountByActivity = new Map<string, number>()
  const pointsByActivity = new Map<string, number>()
  let totalPoints = 0
  for (const l of logs) {
    totalPoints += l.points
    doneCountByActivity.set(l.activityId, (doneCountByActivity.get(l.activityId) ?? 0) + 1)
    pointsByActivity.set(l.activityId, (pointsByActivity.get(l.activityId) ?? 0) + l.points)
    if (mainIds.has(l.activityId)) {
      if (!doneMainByDate.has(l.date)) doneMainByDate.set(l.date, new Set())
      doneMainByDate.get(l.date)!.add(l.activityId)
    }
  }

  const heat: number[] = []
  let completionSum = 0
  for (let d = 1; d <= nDays; d++) {
    const date = `${monthKey}-${String(d).padStart(2, '0')}`
    const done = doneMainByDate.get(date)?.size ?? 0
    const pct = mainIds.size ? done / mainIds.size : 0
    heat.push(pct)
    completionSum += pct
  }

  const activityRows = mainTasks
    .filter((a) => a.kind === 'main')
    .map((a) => ({ name: a.name, done: doneCountByActivity.get(a.id) ?? 0 }))

  const bonusRows = mainTasks
    .filter((a) => a.kind === 'bonus' && (doneCountByActivity.get(a.id) ?? 0) > 0)
    .map((a) => ({ name: a.name, done: doneCountByActivity.get(a.id)!, points: pointsByActivity.get(a.id) ?? 0 }))

  return {
    month: monthKey,
    displayName: me?.displayName ?? 'Member',
    kshetra: me?.kshetra ?? '',
    daysInMonth: nDays,
    firstWeekday: new Date(`${start}T00:00:00Z`).getUTCDay(),
    totalPoints,
    perfectDays: perfect.length,
    bestStreak: longestRun(perfect.map((p) => p.date)),
    avgCompletion: nDays ? Math.round((completionSum / nDays) * 100) : 0,
    heat,
    activityRows,
    bonusRows,
    bonusTotal: bonusRows.reduce((s, r) => s + r.points, 0),
  }
}
