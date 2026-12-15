import 'server-only'
import { desc, eq, isNull, or } from 'drizzle-orm'
import { db, schema } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'

const { announcements } = schema

export type Announcement = { id: string; message: string; kshetra: string | null; createdAt: string }

function view(r: typeof announcements.$inferSelect): Announcement {
  return { id: r.id, message: r.message, kshetra: r.kshetra, createdAt: r.createdAt.toISOString() }
}

/** Announcements targeted to everyone or to the actor's Kshetra. */
export async function listForUser(actor: Actor): Promise<Announcement[]> {
  const rows = await db
    .select()
    .from(announcements)
    .where(or(isNull(announcements.kshetra), eq(announcements.kshetra, actor.kshetra)))
    .orderBy(desc(announcements.createdAt))
    .limit(20)
  return rows.map(view)
}

export async function listAll(actor: Actor): Promise<Announcement[]> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const rows = await db.select().from(announcements).orderBy(desc(announcements.createdAt)).limit(100)
  return rows.map(view)
}

export async function createAnnouncement(actor: Actor, message: string, kshetra: string | null) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.insert(announcements).values({ message, kshetra, createdBy: actor.id })
}

export async function updateAnnouncement(actor: Actor, id: string, message: string, kshetra: string | null) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.update(announcements).set({ message, kshetra }).where(eq(announcements.id, id))
}

export async function deleteAnnouncement(actor: Actor, id: string) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  await db.delete(announcements).where(eq(announcements.id, id))
}
