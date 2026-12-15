import 'server-only'
import type { Transaction } from 'firebase-admin/firestore'
import { adminDb, COL, type UserDoc } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'

/** Record one admin action. Call from inside the same transaction as the change it logs. */
export async function logAction(
  tx: Transaction,
  actor: Actor,
  action: string,
  targetId: string | null,
  before: unknown,
  after: unknown,
): Promise<void> {
  const ref = adminDb().collection(COL.adminActions).doc()
  tx.set(ref, {
    id: ref.id,
    actorId: actor.id,
    action,
    targetId,
    before: before ?? null,
    after: after ?? null,
    createdAt: new Date().toISOString(),
  })
}

export type AuditRow = {
  id: string
  actorName: string
  action: string
  targetId: string | null
  before: unknown
  after: unknown
  createdAt: string
}

export async function listAuditLog(actor: Actor): Promise<AuditRow[]> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const snap = await adminDb().collection(COL.adminActions).orderBy('createdAt', 'desc').limit(100).get()
  const actorIds = [...new Set(snap.docs.map((d) => d.data().actorId as string))]
  const actorDocs = await Promise.all(actorIds.map((id) => adminDb().collection(COL.users).doc(id).get()))
  const nameById = new Map(actorDocs.map((d) => [d.id, (d.data() as UserDoc | undefined)?.displayName ?? 'Unknown']))
  return snap.docs.map((d) => {
    const a = d.data()
    return {
      id: a.id,
      actorName: nameById.get(a.actorId) ?? 'Unknown',
      action: a.action,
      targetId: a.targetId,
      before: a.before,
      after: a.after,
      createdAt: a.createdAt,
    }
  })
}
