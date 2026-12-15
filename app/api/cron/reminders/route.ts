import { NextRequest, NextResponse } from 'next/server'
import { eq, and } from 'drizzle-orm'
import { db, schema } from '@/db'
import { activeDateFor } from '@/lib/policy'
import { sendPush } from '@/lib/push'

const { reminderPrefs, activities, users, activityLogs } = schema

// Vercel Cron: every 15 minutes — see vercel.json. Each reminder fires once,
// in the 15-minute bucket its own time falls in, so this must run on the
// same */15 grid the times are compared against.
export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const due = await db
      .select({
        userId: reminderPrefs.userId,
        activityId: reminderPrefs.activityId,
        time: reminderPrefs.time,
        daysOfWeek: reminderPrefs.daysOfWeek,
        activityName: activities.name,
        timezone: users.timezone,
      })
      .from(reminderPrefs)
      .innerJoin(activities, eq(activities.id, reminderPrefs.activityId))
      .innerJoin(users, eq(users.id, reminderPrefs.userId))
      .where(and(eq(reminderPrefs.enabled, true), eq(activities.active, true)))

    let sent = 0
    for (const r of due) {
      const now = new Date()
      const parts = new Intl.DateTimeFormat('en-US', { timeZone: r.timezone, hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(now)
      const nowMinutes = Number(parts.find((p) => p.type === 'hour')!.value) * 60 + Number(parts.find((p) => p.type === 'minute')!.value)
      const [h, m] = r.time.split(':').map(Number)
      const prefMinutes = h * 60 + m
      if (Math.floor(nowMinutes / 15) !== Math.floor(prefMinutes / 15)) continue

      const weekdayName = new Intl.DateTimeFormat('en-US', { timeZone: r.timezone, weekday: 'short' }).format(now)
      const weekday = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].indexOf(weekdayName)
      if (r.daysOfWeek.length > 0 && !r.daysOfWeek.includes(weekday)) continue

      const date = activeDateFor(r.timezone, now)
      const [done] = await db
        .select({ one: activityLogs.points })
        .from(activityLogs)
        .where(and(eq(activityLogs.userId, r.userId), eq(activityLogs.activityId, r.activityId), eq(activityLogs.date, date)))
        .limit(1)
      if (done) continue

      const { sent: n } = await sendPush(r.userId, { title: 'Aahanik', body: `Don’t forget: ${r.activityName}`, url: '/' })
      sent += n
    }

    return NextResponse.json({ success: true, sent })
  } catch (err) {
    console.error('reminders cron error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
