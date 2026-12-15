import 'server-only'
import { adminDb, COL, type AnnouncementDoc } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'

export type Announcement = { id: string; message: string; kshetra: string | null; createdAt: string }

function view(d: AnnouncementDoc): Announcement {
  return { id: d.id, message: d.message, kshetra: d.kshetra, createdAt: d.createdAt }
}

/** Announcements targeted to everyone or to the actor's Kshetra. */
export async function listForUser(actor: Actor): Promise<Announcement[]> {
  const [everyone, mine] = await Promise.all([
    adminDb().collection(COL.announcements).where('kshetra', '==', null).orderBy('createdAt', 'desc').limit(20).get(),
    adminDb().collection(COL.announcements).where('kshetra', '==', actor.kshetra).orderBy('createdAt', 'desc').limit(20).get(),
  ])
  const all = [...everyone.docs, ...mine.docs].map((d) => d.data() as AnnouncementDoc)
  all.sort((a, b) => (a.createdAt < b.createdAt ? 1 : -1))
  return all.slice(0, 20).map(view)
}

export async function listAll(actor: Actor): Promise<Announcement[]> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const snap = await adminDb().collection(COL.announcements).orderBy('createdAt', 'desc').limit(100).get()
  return snap.docs.map((d) => view(d.data() as AnnouncementDoc))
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
