import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type UserDoc } from '@/db'
import type { Actor } from '@/lib/policy'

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

  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const [userSnap, activitiesSnap, logsSnap, perfectSnap] = await Promise.all([
    userRef.get(),
    adminDb().collection(COL.activities).where('active', '==', true).get(),
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', start).where('date', '<=', end).get(),
    userRef.collection(SUBCOL.perfectDays).where('date', '>=', start).where('date', '<=', end).get(),
  ])
  const me = userSnap.data() as UserDoc | undefined
  const mainTasks = activitiesSnap.docs.map((d) => d.data() as ActivityDoc)
  const mainIds = new Set(mainTasks.filter((a) => a.kind === 'main').map((a) => a.id))

  const doneMainByDate = new Map<string, Set<string>>()
  const doneCountByActivity = new Map<string, number>()
  const pointsByActivity = new Map<string, number>()
  let totalPoints = 0
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    for (const [activityId, entry] of Object.entries(log.activities)) {
      totalPoints += entry.points
      doneCountByActivity.set(activityId, (doneCountByActivity.get(activityId) ?? 0) + 1)
      pointsByActivity.set(activityId, (pointsByActivity.get(activityId) ?? 0) + entry.points)
      if (mainIds.has(activityId)) {
        if (!doneMainByDate.has(log.date)) doneMainByDate.set(log.date, new Set())
        doneMainByDate.get(log.date)!.add(activityId)
      }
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

  const perfectDates = perfectSnap.docs.map((d) => d.id)
  return {
    month: monthKey,
    displayName: me?.displayName ?? 'Member',
    kshetra: me?.kshetra ?? '',
    daysInMonth: nDays,
    firstWeekday: new Date(`${start}T00:00:00Z`).getUTCDay(),
    totalPoints,
    perfectDays: perfectDates.length,
    bestStreak: longestRun(perfectDates),
    avgCompletion: nDays ? Math.round((completionSum / nDays) * 100) : 0,
    heat,
    activityRows,
    bonusRows,
    bonusTotal: bonusRows.reduce((s, r) => s + r.points, 0),
  }
}
