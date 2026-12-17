import { NextRequest, NextResponse } from 'next/server'
import { adminDb, COL, SUBCOL, type ActivityLogDoc, type UserDoc } from '@/db'
import { addDays, displayStreak } from '@/lib/policy'
import { sendPush } from '@/lib/push'

// Vercel Cron: every Monday, 09:00 UTC — see vercel.json.
// Recaps the Monday-Sunday week that just ended, personalized per user.
// Skipped on the 1st of the month: that's the one day this can land on the
// same run as the monthly-report cron (day-of-month 1 can fall on a Monday),
// which would otherwise double-push. Any other Monday is at least a few days
// clear of the 1st, which is just normal weekly cadence, not a pile-up.
// Gives the per-user send loop below room to finish on a growing user list
// instead of silently racing the platform's default (much shorter) timeout.
export const maxDuration = 60

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const today = new Date()
    if (today.getUTCDate() === 1) {
      return NextResponse.json({ success: true, sent: 0, skipped: 'same-day-as-monthly-report' })
    }

    const dateKey = (d: Date) => d.toISOString().slice(0, 10)
    const weekEnd = addDays(dateKey(today), -1) // yesterday — Sunday, since this runs Mondays
    const weekStart = addDays(weekEnd, -6) // Monday
    const priorWeekEnd = addDays(weekStart, -1)
    const priorWeekStart = addDays(priorWeekEnd, -6)

    const logsSnap = await adminDb()
      .collectionGroup(SUBCOL.activityLogs)
      .where('date', '>=', priorWeekStart)
      .where('date', '<=', weekEnd)
      .get()

    const thisWeekByUser = new Map<string, number>()
    const priorWeekByUser = new Map<string, number>()
    for (const doc of logsSnap.docs) {
      const log = doc.data() as ActivityLogDoc
      const userId = doc.ref.parent.parent?.id
      if (!userId) continue
      const bucket = log.date >= weekStart ? thisWeekByUser : priorWeekByUser
      bucket.set(userId, (bucket.get(userId) ?? 0) + log.totalPoints)
    }

    const activeUserIds = [...thisWeekByUser.keys()]
    if (activeUserIds.length === 0) return NextResponse.json({ success: true, sent: 0 })

    const userDocs = await Promise.all(activeUserIds.map((id) => adminDb().collection(COL.users).doc(id).get()))
    let sent = 0
    for (const snap of userDocs) {
      const u = snap.data() as UserDoc | undefined
      if (!u) continue
      const thisWeek = thisWeekByUser.get(u.uid) ?? 0
      if (thisWeek === 0) continue // nothing done — skip rather than nag
      const priorWeek = priorWeekByUser.get(u.uid) ?? 0
      const streak = displayStreak(u.streak, u.lastSubmittedDate)
      const { sent: n } = await sendPush(u.uid, { title: 'Your week in review', body: recapBody(thisWeek, priorWeek, streak), url: '/' })
      sent += n
    }

    return NextResponse.json({ success: true, sent })
  } catch (err) {
    console.error('weekly-recap cron error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}

// Mirrors the two copy variants from the Firebase app: an "up" (or
// steady/first-week) framing with streak + comparison, and a gentler
// no-comparison framing when the week fell short of the one before it.
function recapBody(thisWeek: number, priorWeek: number, streak: number): string {
  const line1 = `${thisWeek} Rajipo earned this week`
  if (priorWeek > 0 && thisWeek < priorWeek) {
    return `${line1}\nKeep going — every practice counts`
  }
  const streakPart = streak >= 2 ? `${streak}-day streak` : null
  // thisWeek >= priorWeek here (the "fell short" case already returned above),
  // so only say "up" when it actually went up — a tie isn't an increase.
  const comparePart = priorWeek > 0 && thisWeek > priorWeek ? `up from ${priorWeek} last week` : null
  const tail = [streakPart, comparePart].filter(Boolean).join('  •  ')
  return tail ? `${line1}\n${tail}` : line1
}
