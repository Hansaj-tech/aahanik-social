import 'server-only'
import { adminDb, adminMessaging, COL, type UserDoc } from '@/db'
import { FieldValue } from 'firebase-admin/firestore'

export type PushPayload = { title: string; body: string; url?: string }

/** Push to every FCM token a user has registered. Drops tokens FCM reports as unregistered. */
export async function sendPush(userId: string, payload: PushPayload): Promise<{ sent: number }> {
  const ref = adminDb().collection(COL.users).doc(userId)
  const snap = await ref.get()
  const tokens = (snap.data() as UserDoc | undefined)?.fcmTokens ?? []
  if (tokens.length === 0) return { sent: 0 }

  const res = await adminMessaging().sendEachForMulticast({
    tokens,
    notification: { title: payload.title, body: payload.body },
    webpush: payload.url ? { fcmOptions: { link: payload.url }, notification: { title: payload.title, body: payload.body } } : undefined,
  })

  const stale = res.responses
    .map((r, i) => (!r.success && r.error?.code === 'messaging/registration-token-not-registered' ? tokens[i] : null))
    .filter((t): t is string => t !== null)
  if (stale.length) await ref.update({ fcmTokens: FieldValue.arrayRemove(...stale) })

  return { sent: res.successCount }
}
