import 'server-only'
import { adminDb, COL, SUBCOL, type ActivityLogDoc, type BonusCompletionDoc, type PerfectDayDoc, type ReminderPrefDoc, type UserDoc } from '@/db'
import type { Actor } from '@/lib/policy'
import { getProfileGuns } from '@/lib/dal/guns'

export interface MyDataExport {
  exportedAt: string
  profile: {
    username: string
    displayName: string
    bio: string | null
    email: string | null
    kshetra: string
    birthDate: string | null
    gender: string | null
    role: string
    createdAt: string
  }
  stats: {
    rajipo: number
    streak: number
    longestStreak: number
    daysLoggedCount: number
    perfectDaysCount: number
  }
  activityLogs: { date: string; activities: Record<string, { points: number; createdAt: string }>; totalPoints: number; noAahanik: boolean }[]
  bonusTaskCompletions: { activityId: string; points: number; createdAt: string; date: string }[]
  perfectDays: { date: string; createdAt: string; bonusPoints?: number }[]
  reminders: { activityId: string; enabled: boolean; time: string; daysOfWeek: number[] }[]
  gunsReceived: { id: string; body: string; status: string; createdAt: string; author: string }[]
  gunsWritten: { id: string; body: string; status: string; createdAt: string; subject: string }[]
}

/** Every piece of data this member's account holds, for the "Download my data" settings action. */
export async function exportMyData(actor: Actor): Promise<MyDataExport> {
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const [userSnap, logsSnap, bonusSnap, perfectSnap, remindersSnap, received, written] = await Promise.all([
    userRef.get(),
    userRef.collection(SUBCOL.activityLogs).get(),
    userRef.collection(SUBCOL.bonusTaskCompletions).get(),
    userRef.collection(SUBCOL.perfectDays).get(),
    userRef.collection(SUBCOL.reminders).get(),
    getProfileGuns(actor, actor.id, 'received'),
    getProfileGuns(actor, actor.id, 'written'),
  ])
  const u = userSnap.data() as UserDoc

  return {
    exportedAt: new Date().toISOString(),
    profile: {
      username: u.username,
      displayName: u.displayName,
      bio: u.bio,
      email: u.email,
      kshetra: u.kshetra,
      birthDate: u.birthDate,
      gender: u.gender ?? null,
      role: u.role,
      createdAt: u.createdAt,
    },
    stats: {
      rajipo: u.rajipo,
      streak: u.streak,
      longestStreak: u.longestStreak,
      daysLoggedCount: u.daysLoggedCount,
      perfectDaysCount: u.perfectDaysCount,
    },
    activityLogs: logsSnap.docs
      .map((d) => d.data() as ActivityLogDoc)
      .sort((a, b) => a.date.localeCompare(b.date))
      .map((l) => ({ date: l.date, activities: l.activities, totalPoints: l.totalPoints, noAahanik: l.none ?? false })),
    bonusTaskCompletions: bonusSnap.docs.map((d) => d.data() as BonusCompletionDoc),
    perfectDays: perfectSnap.docs
      .map((d) => d.data() as PerfectDayDoc)
      .sort((a, b) => a.date.localeCompare(b.date)),
    reminders: remindersSnap.docs.map((d) => d.data() as ReminderPrefDoc),
    gunsReceived: received.map((g) => ({ id: g.id, body: g.body, status: g.status, createdAt: g.createdAt, author: g.author.username })),
    gunsWritten: written.map((g) => ({ id: g.id, body: g.body, status: g.status, createdAt: g.createdAt, subject: g.subject.username || g.subject.displayName })),
  }
}
