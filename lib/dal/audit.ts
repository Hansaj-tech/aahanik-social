import 'server-only'
import { desc, eq } from 'drizzle-orm'
import { db, schema, type DB } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'

const { adminActions, users } = schema

type Tx = Parameters<Parameters<DB['transaction']>[0]>[0]

/** Record one admin action. Call from inside the same transaction as the change it logs. */
export async function logAction(
  tx: Tx,
  actor: Actor,
  action: string,
  targetId: string | null,
  before: unknown,
  after: unknown,
): Promise<void> {
  await tx.insert(adminActions).values({ actorId: actor.id, action, targetId, before, after })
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
  const rows = await db
    .select({
      id: adminActions.id,
      actorName: users.displayName,
      action: adminActions.action,
      targetId: adminActions.targetId,
      before: adminActions.before,
      after: adminActions.after,
      createdAt: adminActions.createdAt,
    })
    .from(adminActions)
    .innerJoin(users, eq(users.id, adminActions.actorId))
    .orderBy(desc(adminActions.createdAt))
    .limit(100)
  return rows.map((r) => ({ ...r, createdAt: r.createdAt.toISOString() }))
}
