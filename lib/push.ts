import 'server-only'
import * as webpush from 'web-push'
import { eq, inArray } from 'drizzle-orm'
import { db, schema } from '@/db'

const { pushSubscriptions } = schema

const vapidPublicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY
const vapidPrivateKey = process.env.VAPID_PRIVATE_KEY
const configured = !!vapidPublicKey && !!vapidPrivateKey
if (configured) webpush.setVapidDetails(process.env.VAPID_SUBJECT ?? 'mailto:admin@example.com', vapidPublicKey!, vapidPrivateKey!)

export type PushPayload = { title: string; body: string; url?: string }

/** Push to every subscription a user has. Drops subscriptions the browser has revoked. */
export async function sendPush(userId: string, payload: PushPayload): Promise<{ sent: number }> {
  if (!configured) return { sent: 0 }
  const subs = await db.select().from(pushSubscriptions).where(eq(pushSubscriptions.userId, userId))
  if (subs.length === 0) return { sent: 0 }

  const stale: string[] = []
  let sent = 0
  await Promise.all(
    subs.map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          JSON.stringify(payload),
        )
        sent++
      } catch (err) {
        const status = (err as { statusCode?: number }).statusCode
        if (status === 404 || status === 410) stale.push(s.endpoint)
      }
    }),
  )
  if (stale.length) await db.delete(pushSubscriptions).where(inArray(pushSubscriptions.endpoint, stale))
  return { sent }
}
