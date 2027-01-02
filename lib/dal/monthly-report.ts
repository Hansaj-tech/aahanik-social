import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type UserDoc } from '@/db'
import { longestRun, type Actor } from '@/lib/policy'
import { isRecorded } from '@/lib/tracker-summary'

function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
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
  gunsWritten: number
}

/** Everything needed to render a member's monthly PDF, for the month `monthKey` ('YYYY-MM'). */
export async function getMonthlyReportData(actor: Actor, monthKey: string): Promise<MonthlyReportData> {
  const [year, month] = monthKey.split('-').map(Number)
  const start = `${monthKey}-01`
  const nDays = daysInMonth(year, month)
  const end = `${monthKey}-${String(nDays).padStart(2, '0')}`
  const nextMonth = month === 12 ? 1 : month + 1
  const nextMonthYear = month === 12 ? year + 1 : year
  const afterEnd = `${nextMonthYear}-${String(nextMonth).padStart(2, '0')}-01`

  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const [userSnap, activitiesSnap, logsSnap, perfectSnap, gunsWrittenSnap] = await Promise.all([
    userRef.get(),
    adminDb().collection(COL.activities).where('active', '==', true).get(),
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', start).where('date', '<=', end).get(),
    userRef.collection(SUBCOL.perfectDays).where('date', '>=', start).where('date', '<=', end).get(),
    // Same (authorId, status, createdAt DESC) composite index as lib/dal/year-in-aahanik.ts's
    // equivalent query — the explicit orderBy keeps it on that deployed index.
    adminDb()
      .collection(COL.guns)
      .where('authorId', '==', actor.id)
      .where('status', '==', 'approved')
      .where('createdAt', '>=', start)
      .where('createdAt', '<', afterEnd)
      .orderBy('createdAt', 'desc')
      .count()
      .get(),
  ])
  const me = userSnap.data() as UserDoc | undefined
  const mainTasks = activitiesSnap.docs.map((d) => d.data() as ActivityDoc)
  const mainIds = new Set(mainTasks.filter((a) => a.kind === 'main').map((a) => a.id))

  const doneMainByDate = new Map<string, Set<string>>()
  const doneCountByActivity = new Map<string, number>()
  const pointsByActivity = new Map<string, number>()
  const recorded: string[] = []
  let totalPoints = 0
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    if (isRecorded({ ids: Object.keys(log.activities), none: log.none ?? false })) recorded.push(log.date)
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
    .filter((a) => a.kind === 'bonus')
    .map((a) => ({ name: a.name, done: doneCountByActivity.get(a.id) ?? 0, points: pointsByActivity.get(a.id) ?? 0 }))

  return {
    month: monthKey,
    displayName: me?.displayName ?? 'Member',
    kshetra: me?.kshetra ?? '',
    daysInMonth: nDays,
    firstWeekday: new Date(`${start}T00:00:00Z`).getUTCDay(),
    totalPoints,
    perfectDays: perfectSnap.size,
    bestStreak: longestRun(recorded),
    avgCompletion: nDays ? Math.round((completionSum / nDays) * 100) : 0,
    heat,
    activityRows,
    bonusRows,
    bonusTotal: bonusRows.reduce((s, r) => s + r.points, 0),
    gunsWritten: gunsWrittenSnap.data().count,
  }
}
