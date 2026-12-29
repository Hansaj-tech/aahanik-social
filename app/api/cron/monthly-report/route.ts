import { NextRequest, NextResponse } from 'next/server'
import { adminDb, COL, type UserDoc } from '@/db'
import { sendPush } from '@/lib/push'

// Vercel Cron: 1st of each month, 09:00 UTC — see vercel.json.
// Sends everyone a push pointing at the month that just ended; the PDF
// itself is generated client-side (see components/settings/monthly-report-button.tsx).
// Gives the per-user send loop below room to finish on a growing user list
// instead of silently racing the platform's default (much shorter) timeout.
export const maxDuration = 60

export async function GET(request: NextRequest) {
  const authHeader = request.headers.get('authorization') ?? ''
  if (!process.env.CRON_SECRET || authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const monthAgo = new Date()
    monthAgo.setUTCMonth(monthAgo.getUTCMonth() - 1)
    const monthLabel = monthAgo.toLocaleDateString('en-US', { month: 'long' })
    const title = `Your ${monthLabel} Report is ready`
    const body = 'See your Rajipo, streaks, and bonus tasks for the month — tap to download your PDF.'

    const snap = await adminDb().collection(COL.users).get()
    let sent = 0
    for (const d of snap.docs) {
      const u = d.data() as UserDoc
      const { sent: n } = await sendPush(u.uid, { title, body, url: '/settings#monthly-report' })
      sent += n
    }

    return NextResponse.json({ success: true, sent })
  } catch (err) {
    console.error('monthly-report cron error:', err)
    return NextResponse.json({ error: 'Internal error' }, { status: 500 })
  }
}
