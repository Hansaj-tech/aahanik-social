import 'server-only'
import { and, desc, eq, gte, inArray, sql, type SQL } from 'drizzle-orm'
import { alias } from 'drizzle-orm/pg-core'
import { db, schema } from '@/db'
import {
  RANGE_INTERVAL,
  canHideGun,
  canModerate,
  canViewGun,
  displayStreak,
  moderatedKshetras,
  type Actor,
  type GunStatus,
} from '@/lib/policy'
import type { FeedRange, FeedSort } from '@/lib/constants'

const { guns, gunPraises, users } = schema
const author = alias(users, 'author')
const subject = alias(users, 'subject')

export const PAGE_SIZE = 20
const DAILY_GUN_LIMIT = 20

export class GunError extends Error {
  name = "GunError"
}

export interface GunPerson {
  username: string
  displayName: string
  avatarUrl: string | null
  streak: number
}

export interface GunView {
  id: string
  body: string
  kshetra: string
  status: GunStatus
  praiseCount: number
  praisedByMe: boolean
  createdAt: string
  approvedAt: string | null
  rejectReason: string | null
  author: GunPerson
  subject: GunPerson
}

function selectGunView(actorId: string) {
  return {
    id: guns.id,
    body: guns.body,
    kshetra: guns.kshetra,
    status: guns.status,
    praiseCount: guns.praiseCount,
    createdAt: guns.createdAt,
    approvedAt: guns.approvedAt,
    rejectReason: guns.rejectReason,
    authorId: guns.authorId,
    subjectId: guns.subjectId,
    praisedByMe: sql<boolean>`exists (select 1 from ${gunPraises} where ${gunPraises.gunId} = ${guns.id} and ${gunPraises.userId} = ${actorId})`,
    aUsername: author.username,
    aName: author.displayName,
    aAvatar: author.avatarUrl,
    aStreak: author.streak,
    aLast: author.lastSubmittedDate,
    sUsername: subject.username,
    sName: subject.displayName,
    sAvatar: subject.avatarUrl,
    sStreak: subject.streak,
    sLast: subject.lastSubmittedDate,
  }
}

type Row = Awaited<ReturnType<typeof baseQuery>>[number]

function baseQuery(actorId: string) {
  return db
    .select(selectGunView(actorId))
    .from(guns)
    .innerJoin(author, eq(author.id, guns.authorId))
    .innerJoin(subject, eq(subject.id, guns.subjectId))
}

function toView(r: Row, actor: Actor): GunView {
  return {
    id: r.id,
    body: r.body,
    kshetra: r.kshetra,
    status: r.status,
    praiseCount: r.praiseCount,
    praisedByMe: !!r.praisedByMe,
    createdAt: r.createdAt.toISOString(),
    approvedAt: r.approvedAt?.toISOString() ?? null,
    // Only the author, subject or a moderator sees why something was rejected.
    rejectReason:
      actor.id === r.authorId || actor.id === r.subjectId || canModerate(actor, r.kshetra) ? r.rejectReason : null,
    author: { username: r.aUsername, displayName: r.aName, avatarUrl: r.aAvatar, streak: displayStreak(r.aStreak, r.aLast) },
    subject: { username: r.sUsername, displayName: r.sName, avatarUrl: r.sAvatar, streak: displayStreak(r.sStreak, r.sLast) },
  }
}

// ---------- Create ----------

export async function createGun(
  actor: Actor,
  input: { subjectUsername: string; body: string; aiAssisted?: boolean },
): Promise<{ id: string }> {
  const [target] = await db
    .select({ id: users.id, kshetra: users.kshetra })
    .from(users)
    .where(eq(users.username, input.subjectUsername))
    .limit(1)
  if (!target) throw new GunError('Could not find that person')
  if (target.id === actor.id) throw new GunError('A ગુણ is about someone else — pick a friend')

  const [{ count }] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(guns)
    .where(and(eq(guns.authorId, actor.id), gte(guns.createdAt, sql`now() - interval '1 day'`)))
  if (count >= DAILY_GUN_LIMIT) throw new GunError('You have shared many ગુણ today — please try again tomorrow')

  const [row] = await db
    .insert(guns)
    .values({
      authorId: actor.id,
      subjectId: target.id,
      body: input.body,
      kshetra: target.kshetra,
      status: 'pending',
      aiAssisted: !!input.aiAssisted,
    })
    .returning({ id: guns.id })
  return row
}

// ---------- Read ----------

export async function getGun(actor: Actor, id: string): Promise<GunView | null> {
  const [r] = await baseQuery(actor.id).where(eq(guns.id, id)).limit(1)
  if (!r) return null
  if (!canViewGun(actor, { authorId: r.authorId, subjectId: r.subjectId, kshetra: r.kshetra, status: r.status })) return null
  return toView(r, actor)
}

export async function getFeed(
  actor: Actor,
  opts: { sort: FeedSort; range: FeedRange; kshetra: string | null; page: number },
): Promise<{ items: GunView[]; hasMore: boolean }> {
  const where: SQL[] = [eq(guns.status, 'approved')]
  if (opts.kshetra) where.push(eq(guns.kshetra, opts.kshetra))
  if (opts.sort === 'top' && opts.range !== 'all') {
    where.push(gte(guns.approvedAt, sql`now() - ${RANGE_INTERVAL[opts.range]}::interval`))
  }
  const order =
    opts.sort === 'new'
      ? [desc(guns.approvedAt), desc(guns.id)]
      : opts.sort === 'top'
        ? [desc(guns.praiseCount), desc(guns.approvedAt), desc(guns.id)]
        : [
            desc(sql`${guns.praiseCount} / power(extract(epoch from (now() - ${guns.approvedAt})) / 3600 + 2, 1.5)`),
            desc(guns.approvedAt),
            desc(guns.id),
          ]
  const page = Math.max(0, Math.min(opts.page, 50))
  const rows = await baseQuery(actor.id)
    .where(and(...where))
    .orderBy(...order)
    .limit(PAGE_SIZE + 1)
    .offset(page * PAGE_SIZE)
  return { items: rows.slice(0, PAGE_SIZE).map((r) => toView(r, actor)), hasMore: rows.length > PAGE_SIZE }
}

/** Guns on a profile. Public sees approved only; the profile owner also sees their pending/hidden/rejected. */
export async function getProfileGuns(
  actor: Actor,
  profileUserId: string,
  tab: 'received' | 'written',
): Promise<GunView[]> {
  const col = tab === 'received' ? guns.subjectId : guns.authorId
  const isOwner = actor.id === profileUserId
  const where = isOwner ? eq(col, profileUserId) : and(eq(col, profileUserId), eq(guns.status, 'approved'))
  const rows = await baseQuery(actor.id).where(where).orderBy(desc(guns.createdAt)).limit(100)
  return rows.map((r) => toView(r, actor))
}

// ---------- Moderation ----------

export async function listPending(actor: Actor): Promise<GunView[]> {
  const ks = moderatedKshetras(actor)
  if (ks !== null && ks.length === 0) return []
  const where = ks === null ? eq(guns.status, 'pending') : and(eq(guns.status, 'pending'), inArray(guns.kshetra, ks))
  const rows = await baseQuery(actor.id).where(where).orderBy(guns.createdAt).limit(100)
  return rows.map((r) => toView(r, actor))
}

export async function reviewGun(actor: Actor, id: string, approve: boolean, reason: string | null): Promise<void> {
  await db.transaction(async (tx) => {
    const [g] = await tx
      .select({ kshetra: guns.kshetra, status: guns.status, authorId: guns.authorId, subjectId: guns.subjectId })
      .from(guns)
      .where(eq(guns.id, id))
      .for('update')
    if (!g) throw new GunError('ગુણ not found')
    if (!canModerate(actor, g.kshetra)) throw new GunError('Not authorized')
    if (actor.id === g.authorId || actor.id === g.subjectId) {
      throw new GunError('You cannot review a ગુણ you wrote or that is about you')
    }
    if (g.status !== 'pending') throw new GunError('This ગુણ was already reviewed')
    await tx
      .update(guns)
      .set(
        approve
          ? { status: 'approved', approvedAt: sql`now()`, reviewedBy: actor.id, rejectReason: null }
          : { status: 'rejected', reviewedBy: actor.id, rejectReason: reason },
      )
      .where(eq(guns.id, id))
  })
}

/** The subject can hide an approved Gun about them, or show it again. */
export async function setHidden(actor: Actor, id: string, hidden: boolean): Promise<void> {
  await db.transaction(async (tx) => {
    const [g] = await tx
      .select({ authorId: guns.authorId, subjectId: guns.subjectId, kshetra: guns.kshetra, status: guns.status })
      .from(guns)
      .where(eq(guns.id, id))
      .for('update')
    if (!g || !canHideGun(actor, g)) throw new GunError('Not authorized')
    await tx
      .update(guns)
      .set({ status: hidden ? 'hidden' : 'approved' })
      .where(eq(guns.id, id))
  })
}

// ---------- Praise ----------

/** Toggle praise. Counter and praise row change together; the PK makes double-praise impossible. */
export async function togglePraise(actor: Actor, id: string, praise: boolean): Promise<{ praiseCount: number; praised: boolean }> {
  return db.transaction(async (tx) => {
    const [g] = await tx.select({ status: guns.status }).from(guns).where(eq(guns.id, id)).for('update')
    if (!g || g.status !== 'approved') throw new GunError('This ગુણ is not available')
    if (praise) {
      const inserted = await tx
        .insert(gunPraises)
        .values({ gunId: id, userId: actor.id })
        .onConflictDoNothing()
        .returning({ gunId: gunPraises.gunId })
      if (inserted.length) await tx.update(guns).set({ praiseCount: sql`${guns.praiseCount} + 1` }).where(eq(guns.id, id))
    } else {
      const deleted = await tx
        .delete(gunPraises)
        .where(and(eq(gunPraises.gunId, id), eq(gunPraises.userId, actor.id)))
        .returning({ gunId: gunPraises.gunId })
      if (deleted.length) await tx.update(guns).set({ praiseCount: sql`${guns.praiseCount} - 1` }).where(eq(guns.id, id))
    }
    const [after] = await tx.select({ praiseCount: guns.praiseCount }).from(guns).where(eq(guns.id, id))
    return { praiseCount: after.praiseCount, praised: praise }
  })
}

/** Public counts for a profile header (approved Guns only). */
export async function getProfileCounts(profileUserId: string): Promise<{ received: number; praise: number; written: number }> {
  const [r] = await db
    .select({
      received: sql<number>`count(*) filter (where ${guns.subjectId} = ${profileUserId})::int`,
      praise: sql<number>`coalesce(sum(${guns.praiseCount}) filter (where ${guns.subjectId} = ${profileUserId}), 0)::int`,
      written: sql<number>`count(*) filter (where ${guns.authorId} = ${profileUserId})::int`,
    })
    .from(guns)
    .where(and(eq(guns.status, 'approved'), sql`(${guns.subjectId} = ${profileUserId} or ${guns.authorId} = ${profileUserId})`))
  return r ?? { received: 0, praise: 0, written: 0 }
}
