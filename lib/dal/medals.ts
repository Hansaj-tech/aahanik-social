import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, COL, type UserDoc } from '@/db'
import { getTracker } from '@/lib/dal/tracker'
import { toActor } from '@/lib/dal/session'
import type { Actor } from '@/lib/policy'
import type { MedalId, MedalStats } from '@/lib/medals'

/** ગુણ someone wrote. One the other person later hid still counts: that wasn't the writer's doing. */
export async function getGunCounts(uid: string): Promise<Pick<MedalStats, 'gunsWritten' | 'gunsApproved'>> {
  const mine = adminDb().collection(COL.guns).where('authorId', '==', uid)
  const [written, approved] = await Promise.all([
    mine.where('status', 'in', ['pending', 'approved', 'hidden']).count().get(),
    mine.where('status', 'in', ['approved', 'hidden']).count().get(),
  ])
  return { gunsWritten: written.data().count, gunsApproved: approved.data().count }
}

/** Your own numbers only: they give away Rajipo, which is private. */
export async function getMedalStats(me: UserDoc): Promise<MedalStats> {
  const [{ rajipo, longestStreak, tally }, guns] = await Promise.all([getTracker(toActor(me), me.timezone, me), getGunCounts(me.uid)])
  return { rajipo, longestStreak, tally, ...guns }
}

/** Remembers that these have been shown, on every device, so none pops up twice. */
export async function markMedalsSeen(actor: Actor, ids: MedalId[]): Promise<void> {
  await adminDb().collection(COL.users).doc(actor.id).update({ seenMedals: FieldValue.arrayUnion(...ids) })
}
