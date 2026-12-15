import 'server-only'
import { and, eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import type { Actor } from '@/lib/policy'

const { pushSubscriptions, reminderPrefs } = schema

export async function saveSubscription(actor: Actor, endpoint: string, p256dh: string, auth: string): Promise<void> {
  await db
    .insert(pushSubscriptions)
    .values({ endpoint, userId: actor.id, p256dh, auth })
    .onConflictDoUpdate({ target: pushSubscriptions.endpoint, set: { userId: actor.id, p256dh, auth } })
}

export async function removeSubscription(actor: Actor, endpoint: string): Promise<void> {
  await db.delete(pushSubscriptions).where(and(eq(pushSubscriptions.endpoint, endpoint), eq(pushSubscriptions.userId, actor.id)))
}

export type ReminderPref = { activityId: string; enabled: boolean; time: string; daysOfWeek: number[] }

export async function listReminders(actor: Actor): Promise<ReminderPref[]> {
  return db
    .select({ activityId: reminderPrefs.activityId, enabled: reminderPrefs.enabled, time: reminderPrefs.time, daysOfWeek: reminderPrefs.daysOfWeek })
    .from(reminderPrefs)
    .where(eq(reminderPrefs.userId, actor.id))
}

export async function saveReminder(actor: Actor, pref: ReminderPref): Promise<void> {
  await db
    .insert(reminderPrefs)
    .values({ userId: actor.id, ...pref })
    .onConflictDoUpdate({ target: [reminderPrefs.userId, reminderPrefs.activityId], set: { enabled: pref.enabled, time: pref.time, daysOfWeek: pref.daysOfWeek } })
}
