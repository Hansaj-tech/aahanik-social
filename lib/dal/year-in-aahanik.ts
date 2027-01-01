import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityLogDoc, type GunDoc, type UserDoc } from '@/db'
import { tierIndex, type Actor } from '@/lib/policy'
import { GUN_POST_POINTS, GUN_PRAISE_POINTS } from '@/lib/constants'

/** Same run-length algorithm as lib/dal/monthly-report.ts's longestRun, over whatever
 * date range the caller already filtered perfectDays to. */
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

export interface YearInAahanikData {
  year: number
  tasksCompleted: number
  gunsWritten: number
  gunsReceived: number
  praiseReceived: number
  bestStreak: number
  perfectDays: number
  rajipoEarned: number
  rajipo: number
  tierIndex: number
  kshetra: string
  kshetraRank: number | null
  kshetraSize: number
}

/** Everything behind the birthday "Year in Aahanik" celebration, for Jan 1 of `year` through
 * today. Rajipo earned is an approximation (task points + perfect-day bonus + ગુણ written/praise
 * at their fixed point values) — it leaves out ગુણ-comment Rajipo, which nobody tracks per
 * range, since this is a celebratory recap, not an accounting statement. */
export async function getYearInAahanik(actor: Actor, me: Pick<UserDoc, 'rajipo' | 'kshetra'>, stages: number[], year: number): Promise<YearInAahanikData> {
  const start = `${year}-01-01`
  const startIso = `${start}T00:00:00.000Z`
  const userRef = adminDb().collection(COL.users).doc(actor.id)

  // Matching lib/dal/guns.ts's getProfileGuns: an explicit descending orderBy on createdAt, so
  // this uses the same (authorId/subjectId, status, createdAt DESC) composite index that's
  // already deployed — the implicit ascending sort a bare range filter asks for needs a
  // different, undeployed index and fails at query time.
  const [logsSnap, perfectSnap, writtenCountSnap, receivedSnap, kshetraSnap] = await Promise.all([
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', start).get(),
    userRef.collection(SUBCOL.perfectDays).where('date', '>=', start).get(),
    adminDb().collection(COL.guns).where('authorId', '==', actor.id).where('status', '==', 'approved').where('createdAt', '>=', startIso).orderBy('createdAt', 'desc').count().get(),
    adminDb().collection(COL.guns).where('subjectId', '==', actor.id).where('status', '==', 'approved').where('createdAt', '>=', startIso).orderBy('createdAt', 'desc').get(),
    adminDb().collection(COL.users).where('kshetra', '==', me.kshetra).get(),
  ])

  let tasksCompleted = 0
  let taskPoints = 0
  for (const doc of logsSnap.docs) {
    const log = doc.data() as ActivityLogDoc
    const entries = Object.values(log.activities)
    tasksCompleted += entries.length
    taskPoints += entries.reduce((s, e) => s + e.points, 0)
  }

  const perfectDates = perfectSnap.docs.map((d) => d.id)
  const bonusPoints = perfectSnap.docs.reduce((s, d) => s + (d.data().bonusPoints ?? 0), 0)

  const gunsWritten = writtenCountSnap.data().count
  const received = receivedSnap.docs.map((d) => d.data() as GunDoc)
  const praiseReceived = received.reduce((s, g) => s + g.praiseCount, 0)

  const rajipoEarned = taskPoints + bonusPoints + gunsWritten * GUN_POST_POINTS + praiseReceived * GUN_PRAISE_POINTS

  // Same tie-break as lib/dal/leaderboard.ts's rank(): perfect days first, then lifetime
  // Rajipo, so a member who skipped a task can't out-rank a 100%-day streak on raw points.
  const kshetraSorted = kshetraSnap.docs
    .map((d) => d.data() as UserDoc)
    .sort((a, b) => b.perfectDaysCount - a.perfectDaysCount || b.rajipo - a.rajipo || (a.displayName ?? '').localeCompare(b.displayName ?? ''))
  const idx = kshetraSorted.findIndex((u) => u.uid === actor.id)

  return {
    year,
    tasksCompleted,
    gunsWritten,
    gunsReceived: received.length,
    praiseReceived,
    bestStreak: longestRun(perfectDates),
    perfectDays: perfectDates.length,
    rajipoEarned,
    rajipo: me.rajipo,
    tierIndex: stages.length ? tierIndex(me.rajipo, stages) : -1,
    kshetra: me.kshetra,
    kshetraRank: idx >= 0 ? idx + 1 : null,
    kshetraSize: kshetraSorted.length,
  }
}
