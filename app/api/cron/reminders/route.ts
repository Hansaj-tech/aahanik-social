import { NextRequest, NextResponse } from 'next/server'
import { adminDb, COL, SUBCOL, type ActivityDoc, type ActivityLogDoc, type ReminderPrefDoc, type UserDoc } from '@/db'
import { activeDateFor } from '@/lib/policy'
import { sendPush } from '@/lib/push'

// Vercel Cron: once a day — see vercel.json. The Hobby plan can't run a cron
// more than once a day, so this can't fire at each reminder's own chosen
// time; it instead sends every enabled, not-yet-done reminder in this one
// daily run. Move back to a */15 schedule and the per-time check below once
// on a plan that allows it.
// Gives the per-reminder loop below (several sequential Firestore reads each)
// room to finish on a growing reminder list instead of racing the platform's
// default (much shorter) timeout.
export const maxDuration = 60

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const db = adminDb()
    const [dueSnap, activitiesSnap] = await Promise.all([
      db.collectionGroup(SUBCOL.reminders).where('enabled', '==', true).get(),
      db.collection(COL.activities).where('active', '==', true).get(),
    ])
    const activeActivities = new Map(activitiesSnap.docs.map((d) => [d.id, d.data() as ActivityDoc]))

    let sent = 0
    for (const doc of dueSnap.docs) {
      const r = doc.data() as ReminderPrefDoc
      const act = activeActivities.get(r.activityId)
      if (!act) continue
      const userRef = doc.ref.parent.parent
      if (!userRef) continue
      const userSnap = await userRef.get()
      const user = userSnap.data() as UserDoc | undefined
      if (!user) continue

      const now = new Date()
      const weekdayName = new Intl.DateTimeFormat('en-US', { timeZone: user.timezone, weekday: 'short' }).format(now)
      const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekdayName)
      if (r.daysOfWeek.length > 0 && !r.daysOfWeek.includes(weekday)) continue

      const date = activeDateFor(user.timezone, now)
      const daySnap = await userRef.collection(SUBCOL.activityLogs).doc(date).get()
      const day = daySnap.data() as ActivityLogDoc | undefined
      if (day?.none || day?.activities[r.activityId]) continue

      const { sent: n } = await sendPush(user.uid, { title: 'Aahanik', body: `Don’t forget: ${act.name}`, url: '/' })
      sent += n
    }

    return NextResponse.json({ success: true, sent })
  } catch (err) {
    console.error('reminders cron error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
