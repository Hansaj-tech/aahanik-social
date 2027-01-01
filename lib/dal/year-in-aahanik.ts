import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityLogDoc, type GunDoc, type UserDoc } from '@/db'
import { birthdayIn } from '@/lib/birthday'
import { GUN_POST_POINTS, type Gender } from '@/lib/constants'
import { longestRun } from '@/lib/policy'
import { isRecorded } from '@/lib/tracker-summary'

export interface YearInAahanikData {
  /** The year of the birthday it ends on, which is also how it is remembered as seen. */
  year: number
  /** From the last birthday (included) to this one (not included). */
  from: string
  to: string
  displayName: string
  gender: Gender | null
  tasksCompleted: number
  gunsWritten: number
  gunsReceived: number
  praiseReceived: number
  bestStreak: number
  perfectDays: number
  rajipoEarned: number
  kshetra: string
  kshetraRank: number
  kshetraSize: number
}

/** Everything behind the birthday "Year in Aahanik": from their last birthday to the one in `year`.
 * Rajipo earned leaves out what came from commenting on and praising ગુણ, which nobody tracks per
 * range — this is a celebratory recap, not an accounting statement. */
export async function getYearInAahanik(me: UserDoc & { birthMonthDay: string }, year: number): Promise<YearInAahanikData> {
  const from = birthdayIn(year - 1, me.birthMonthDay)
  const to = birthdayIn(year, me.birthMonthDay)
  const userRef = adminDb().collection(COL.users).doc(me.uid)
  // Matching lib/dal/guns.ts's getProfileGuns: an explicit descending orderBy on createdAt, so
  // this uses the same (authorId/subjectId, status, createdAt DESC) composite index that's
  // already deployed — the implicit ascending sort a bare range filter asks for needs a
  // different, undeployed index and fails at query time.
  const guns = (who: 'authorId' | 'subjectId') =>
    adminDb().collection(COL.guns).where(who, '==', me.uid).where('status', '==', 'approved').where('createdAt', '>=', from).where('createdAt', '<', to).orderBy('createdAt', 'desc')

  const [logsSnap, perfectSnap, writtenCountSnap, receivedSnap, kshetraSnap] = await Promise.all([
    userRef.collection(SUBCOL.activityLogs).where('date', '>=', from).where('date', '<', to).get(),
    userRef.collection(SUBCOL.perfectDays).where('date', '>=', from).where('date', '<', to).get(),
    guns('authorId').count().get(),
    guns('subjectId').get(),
    adminDb().collection(COL.users).where('kshetra', '==', me.kshetra).select('rajipo').get(),
  ])

  const logs = logsSnap.docs.map((d) => d.data() as ActivityLogDoc)
  const tasks = logs.flatMap((l) => Object.values(l.activities))
  const gunsWritten = writtenCountSnap.data().count
  const received = receivedSnap.docs.map((d) => d.data() as GunDoc)

  return {
    year,
    from,
    to,
    displayName: me.displayName,
    gender: me.gender ?? null,
    tasksCompleted: tasks.length,
    gunsWritten,
    gunsReceived: received.length,
    praiseReceived: received.reduce((n, g) => n + g.praiseCount, 0),
    // The same rule as the streak on home: any recorded day counts.
    bestStreak: longestRun(logs.filter((l) => isRecorded({ ids: Object.keys(l.activities), none: l.none ?? false })).map((l) => l.date)),
    perfectDays: perfectSnap.size,
    rajipoEarned: tasks.reduce((n, t) => n + t.points, 0) + perfectSnap.docs.reduce((n, d) => n + (d.data().bonusPoints ?? 0), 0) + gunsWritten * GUN_POST_POINTS,
    kshetra: me.kshetra,
    // As on the lifetime leaderboard: by Rajipo alone, and a tie shares the rank.
    kshetraRank: 1 + kshetraSnap.docs.filter((d) => d.data().rajipo > me.rajipo).length,
    kshetraSize: kshetraSnap.size,
  }
}
