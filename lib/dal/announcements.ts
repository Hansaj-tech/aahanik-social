import 'server-only'
import { adminDb, COL, SUBCOL, type AnnouncementDoc } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'

export type Announcement = { id: string; message: string; kshetra: string | null; createdAt: string; seen: boolean }

function view(d: AnnouncementDoc, seenIds: Set<string>): Announcement {
  return { id: d.id, message: d.message, kshetra: d.kshetra, createdAt: d.createdAt, seen: seenIds.has(d.id) }
}

/** Announcements targeted to everyone or to the actor's Kshetra, newest first, each flagged
 * with whether the actor has already dismissed it — server-tracked (users/{uid}/seenAnnouncements)
 * so dismissal survives across devices, unlike the old localStorage approach. */
export async function listForUser(actor: Actor): Promise<Announcement[]> {
  const [everyone, mine, seenSnap] = await Promise.all([
    adminDb().collection(COL.announcements).where('kshetra', '==', null).orderBy('createdAt', 'desc').limit(20).get(),
    adminDb().collection(COL.announcements).where('kshetra', '==', actor.kshetra).orderBy('createdAt', 'desc').limit(20).get(),
    adminDb().collection(COL.users).doc(actor.id).collection(SUBCOL.seenAnnouncements).get(),
  ])
  const seenIds = new Set(seenSnap.docs.map((d) => d.id))
  const all = [...everyone.docs, ...mine.docs].map((d) => d.data() as AnnouncementDoc)
  all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return all.slice(0, 20).map((d) => view(d, seenIds))
}

/** Dismiss one announcement for the actor only — written once, never needs undoing. */
export async function dismissAnnouncement(actor: Actor, id: string): Promise<void> {
  await adminDb()
    .collection(COL.users)
    .doc(actor.id)
    .collection(SUBCOL.seenAnnouncements)
    .doc(id)
    .set({ announcementId: id, seenAt: new Date().toISOString() })
}

export async function listAll(actor: Actor): Promise<Announcement[]> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const snap = await adminDb().collection(COL.announcements).orderBy('createdAt', 'desc').limit(100).get()
  // "seen" is meaningless for the admin composer's own list — it manages the announcements, not its own inbox.
  return snap.docs.map((d) => view(d.data() as AnnouncementDoc, new Set()))
}

export async function createAnnouncement(actor: Actor, message: string, kshetra: string | null) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const ref = adminDb().collection(COL.announcements).doc()
  await ref.set({ id: ref.id, message, kshetra, createdBy: actor.id, createdAt: new Date().toISOString() })
}

export async function updateAnnouncement(actor: Actor, id: string, message: string, kshetra: string | null) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await adminDb().collection(COL.announcements).doc(id).update({ message, kshetra })
}

export async function deleteAnnouncement(actor: Actor, id: string) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await adminDb().collection(COL.announcements).doc(id).delete()
}
