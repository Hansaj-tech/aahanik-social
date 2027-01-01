import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, COL, SUBCOL, type ReminderPrefDoc } from '@/db'
import type { Actor } from '@/lib/policy'
import { UserError } from '@/lib/dal/result'

export async function saveFcmToken(actor: Actor, token: string): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ fcmTokens: FieldValue.arrayUnion(token) })
}

export async function removeFcmToken(actor: Actor, token: string): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ fcmTokens: FieldValue.arrayRemove(token) })
}

export type ReminderPref = { activityId: string; enabled: boolean; time: string; daysOfWeek: number[] }

export async function listReminders(actor: Actor): Promise<ReminderPref[]> {
  const snap = await adminDb().collection(COL.users).doc(actor.id).collection(SUBCOL.reminders).get()
  return snap.docs.map((d) => d.data() as ReminderPrefDoc)
}

export async function saveReminder(actor: Actor, pref: ReminderPref): Promise<void> {
  // Enabling needs a real, active task — otherwise one user could create unlimited reminder docs the
  // daily cron reads. Disabling is always allowed (the cron never reads disabled ones).
  if (pref.enabled) {
    const act = await adminDb().collection(COL.activities).doc(pref.activityId).get()
    if (!act.exists || !(act.data() as { active?: boolean }).active) throw new UserError('That task no longer exists')
  }
  await adminDb().collection(COL.users).doc(actor.id).collection(SUBCOL.reminders).doc(pref.activityId).set(pref)
}
