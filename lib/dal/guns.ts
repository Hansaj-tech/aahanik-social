import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { del } from '@vercel/blob'
import { adminDb, COL, SUBCOL, type GunCommentDoc, type GunDoc, type GunOtherPersonType, type UserDoc } from '@/db'
import { getConfig } from '@/lib/dal/config'
import {
  canEditGun,
  isOwnPhotoPath,
  canHideGun,
  canSeeMembers,
  canModerate,
  canViewGun,
  displayStreak,
  hotScore,
  moderatedKshetras,
  utcDateKey,
  type Actor,
  type GunStatus,
} from '@/lib/policy'
import { rajipoAwardPatch } from '@/lib/rajipo-period'
import { GUN_COMMENT_POINTS, GUN_POST_POINTS, GUN_PRAISE_POINTS, type FeedRange, type FeedSort, type Gender } from '@/lib/constants'

export const PAGE_SIZE = 20
const DAILY_GUN_LIMIT = 20
const RANGE_MS: Record<FeedRange, number | null> = { day: 86_400_000, week: 7 * 86_400_000, month: 30 * 86_400_000, all: null }

export class GunError extends Error {
  name = 'GunError'
}

export interface GunPerson {
  username: string
  displayName: string
  gender: Gender | null
  avatarUrl: string | null
  streak: number
  /** Set when this isn't a real app user — picked by type + a manually-typed name
   * instead of tagging someone. No profile to link to, no streak. */
  otherType: GunOtherPersonType | null
}

export interface GunView {
  id: string
  body: string
  photoPath: string | null
  kshetra: string
  status: GunStatus
  praiseCount: number
  commentCount: number
  praisedByMe: boolean
  createdAt: string
  approvedAt: string | null
  editedAt: string | null
  hashtag: string | null
  rejectReason: string | null
  author: GunPerson
  subject: GunPerson
}

function toPerson(u: UserDoc | undefined): GunPerson {
  if (!u) return { username: '', displayName: '[deleted]', gender: null, avatarUrl: null, streak: 0, otherType: null }
  return { username: u.username, displayName: u.displayName, gender: u.gender ?? null, avatarUrl: u.avatarUrl, streak: displayStreak(u.streak, u.lastSubmittedDate), otherType: null }
}

function toOtherPerson(o: { type: GunOtherPersonType; name: string }): GunPerson {
  return { username: '', displayName: o.name, gender: null, avatarUrl: null, streak: 0, otherType: o.type }
}

/** Batch-hydrates raw gun docs into GunViews: live author/subject profile data, and whether `actor` praised each one.
 * One `getAll` per batch, not N parallel `.get()` calls — same reads, a single round trip each. */
async function hydrate(actor: Actor, docs: GunDoc[]): Promise<GunView[]> {
  const userIds = [...new Set(docs.flatMap((g) => [g.authorId, g.subjectId]).filter((id): id is string => !!id))]
  const userRefs = userIds.map((id) => adminDb().collection(COL.users).doc(id))
  const praiseRefs = docs.map((g) => adminDb().collection(COL.guns).doc(g.id).collection(SUBCOL.praises).doc(actor.id))
  const [userDocs, praiseSnaps] = await Promise.all([
    userRefs.length ? adminDb().getAll(...userRefs) : Promise.resolve([]),
    praiseRefs.length ? adminDb().getAll(...praiseRefs) : Promise.resolve([]),
  ])
  const userById = new Map(userDocs.map((d) => [d.id, d.data() as UserDoc | undefined]))
  return docs.map((g, i) => ({
    id: g.id,
    body: g.body,
    photoPath: g.photoPath ?? null,
    kshetra: g.kshetra,
    status: g.status,
    praiseCount: g.praiseCount,
    commentCount: g.commentCount ?? 0,
    praisedByMe: praiseSnaps[i].exists,
    createdAt: g.createdAt,
    approvedAt: g.approvedAt,
    editedAt: g.editedAt ?? null,
    hashtag: g.hashtag ?? null,
    rejectReason: actor.id !== g.subjectId && (actor.id === g.authorId || canModerate(actor, g.kshetra)) ? g.rejectReason : null,
    author: toPerson(userById.get(g.authorId)),
    subject: g.subjectId ? toPerson(userById.get(g.subjectId)) : toOtherPerson(g.otherSubject ?? { type: 'Haribhakt', name: '[unknown]' }),
  }))
}

/** Awards (or, with a negative amount, claws back) Rajipo for a social action on a ગુણ —
 * posting, commenting, praising — in its own transaction so it never races the same
 * person's other actions. A no-op if the user doc is somehow gone. */
async function awardRajipo(userId: string, amount: number): Promise<void> {
  const ref = adminDb().collection(COL.users).doc(userId)
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const u = snap.data() as UserDoc | undefined
    if (!u) return
    tx.update(ref, { rajipo: FieldValue.increment(amount), ...rajipoAwardPatch(u, utcDateKey(new Date()), amount) })
  })
}

// ---------- Create ----------

export async function createGun(
  actor: Actor,
  input: {
    subjectUsername?: string | null
    /** Set instead of subjectUsername when the ગુણ is about someone without an app account. */
    otherSubject?: { type: GunOtherPersonType; name: string } | null
    body: string
    photoPath?: string | null
    hashtag?: string | null
    aiAssisted?: boolean
  },
): Promise<{ id: string }> {
  // The path came from the client — never trust it points at this actor's own upload
  // without checking. Without this, anyone could attach someone else's already-uploaded
  // private photo (if they ever saw its path) to a ગુણ of their own, and it would render
  // for every viewer that ગુણ is visible to.
  if (input.photoPath && !isOwnPhotoPath(actor.id, input.photoPath)) throw new GunError('Invalid photo')

  // Only one of the admin's current presets — never a freeform tag typed around validation.
  let hashtag: string | null = null
  if (input.hashtag) {
    const config = await getConfig()
    if (!(config.gunHashtags ?? []).includes(input.hashtag)) throw new GunError('Pick one of the available hashtags')
    hashtag = input.hashtag
  }

  let subjectId: string | null = null
  let otherSubject: { type: GunOtherPersonType; name: string } | null = null
  let kshetra: string

  if (input.otherSubject) {
    otherSubject = input.otherSubject
    // No real subject to take a Kshetra from — it goes to the author's own Kshetra admin for review.
    kshetra = actor.kshetra
  } else {
    if (!input.subjectUsername) throw new GunError('Could not find that person')
    const targetSnap = await adminDb().collection(COL.users).where('usernameLower', '==', input.subjectUsername.toLowerCase()).limit(1).get()
    const target = targetSnap.docs[0]?.data() as UserDoc | undefined
    if (!target) throw new GunError('Could not find that person')
    if (target.uid === actor.id) throw new GunError('A ગુણ is about someone else — pick a friend')
    subjectId = target.uid
    kshetra = target.kshetra
  }

  const since = new Date(Date.now() - 86_400_000).toISOString()
  const countSnap = await adminDb().collection(COL.guns).where('authorId', '==', actor.id).where('createdAt', '>=', since).count().get()
  if (countSnap.data().count >= DAILY_GUN_LIMIT) throw new GunError('You have shared many ગુણ today — please try again tomorrow')

  const ref = adminDb().collection(COL.guns).doc()
  const doc: GunDoc = {
    id: ref.id,
    authorId: actor.id,
    subjectId,
    otherSubject,
    body: input.body,
    photoPath: input.photoPath ?? null,
    hashtag,
    kshetra,
    status: 'pending',
    praiseCount: 0,
    aiAssisted: !!input.aiAssisted,
    createdAt: new Date().toISOString(),
    approvedAt: null,
    reviewedBy: null,
    rejectReason: null,
  }
  await ref.set(doc)
  return { id: ref.id }
}

// ---------- Read ----------

export async function getGun(actor: Actor, id: string): Promise<GunView | null> {
  const snap = await adminDb().collection(COL.guns).doc(id).get()
  const g = snap.data() as GunDoc | undefined
  if (!g) return null
  if (!canViewGun(actor, g)) return null
  return (await hydrate(actor, [g]))[0]
}

/** `hot` has no Firestore-native sort: a bounded recent-approved pool is scored
 * and ordered in JS. Fine at this app's scale; would need a real search/score
 * service if the feed grew large. */
const HOT_CANDIDATE_POOL = 300

export async function getFeed(
  actor: Actor,
  opts: { sort: FeedSort; range: FeedRange; kshetra: string | null; hashtag?: string | null; page: number },
): Promise<{ items: GunView[]; hasMore: boolean }> {
  const page = Math.max(0, Math.min(opts.page, 50))
  let q = adminDb().collection(COL.guns).where('status', '==', 'approved') as FirebaseFirestore.Query
  if (opts.kshetra) q = q.where('kshetra', '==', opts.kshetra)

  // A hashtag has no composite index of its own — same workaround as 'hot'/'top' below:
  // pull a bounded, already-indexed pool (status[+kshetra]+approvedAt) and filter/paginate in
  // JS, newest first, regardless of opts.sort. Fine at this app's scale.
  if (opts.hashtag) {
    const snap = await q.orderBy('approvedAt', 'desc').limit(HOT_CANDIDATE_POOL).get()
    const docs = snap.docs.map((d) => d.data() as GunDoc).filter((g) => g.hashtag === opts.hashtag)
    const windowed = docs.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE + 1)
    return { items: await hydrate(actor, windowed.slice(0, PAGE_SIZE)), hasMore: windowed.length > PAGE_SIZE }
  }

  if (opts.sort === 'hot') {
    const snap = await q.orderBy('approvedAt', 'desc').limit(HOT_CANDIDATE_POOL).get()
    const docs = snap.docs.map((d) => d.data() as GunDoc)
    const now = new Date()
    docs.sort((a, b) => hotScore(b.praiseCount, new Date(b.approvedAt!), now) - hotScore(a.praiseCount, new Date(a.approvedAt!), now))
    const windowed = docs.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE + 1)
    return { items: (await hydrate(actor, windowed.slice(0, PAGE_SIZE))), hasMore: windowed.length > PAGE_SIZE }
  }

  if (opts.sort === 'top') {
    const rangeMs = RANGE_MS[opts.range]
    if (rangeMs) {
      // Firestore requires the first orderBy to match an inequality filter's
      // field, so a range filter on approvedAt rules out a native orderBy on
      // praiseCount — same workaround as 'hot': a bounded pool, sorted in JS.
      const since = new Date(Date.now() - rangeMs).toISOString()
      const snap = await q.where('approvedAt', '>=', since).orderBy('approvedAt', 'desc').limit(HOT_CANDIDATE_POOL).get()
      const docs = snap.docs.map((d) => d.data() as GunDoc)
      docs.sort((a, b) => b.praiseCount - a.praiseCount || b.approvedAt!.localeCompare(a.approvedAt!))
      const windowed = docs.slice(page * PAGE_SIZE, page * PAGE_SIZE + PAGE_SIZE + 1)
      return { items: await hydrate(actor, windowed.slice(0, PAGE_SIZE)), hasMore: windowed.length > PAGE_SIZE }
    }
    q = q.orderBy('praiseCount', 'desc').orderBy('approvedAt', 'desc')
  } else {
    q = q.orderBy('approvedAt', 'desc')
  }
  const snap = await q.offset(page * PAGE_SIZE).limit(PAGE_SIZE + 1).get()
  const docs = snap.docs.map((d) => d.data() as GunDoc)
  return { items: await hydrate(actor, docs.slice(0, PAGE_SIZE)), hasMore: docs.length > PAGE_SIZE }
}

/** Guns on a profile. Everyone sees approved ones. The owner also sees everything they wrote, and
 * the ones about them that they hid; pending or rejected ones about them stay out of sight. */
export async function getProfileGuns(actor: Actor, profileUserId: string, tab: 'received' | 'written'): Promise<GunView[]> {
  const field = tab === 'received' ? 'subjectId' : 'authorId'
  const isOwner = actor.id === profileUserId
  let q = adminDb().collection(COL.guns).where(field, '==', profileUserId) as FirebaseFirestore.Query
  if (!isOwner) q = q.where('status', '==', 'approved')
  else if (tab === 'received') q = q.where('status', 'in', ['approved', 'hidden'])
  const snap = await q.orderBy('createdAt', 'desc').limit(100).get()
  return hydrate(actor, snap.docs.map((d) => d.data() as GunDoc))
}

// ---------- Moderation ----------

export async function listPending(actor: Actor): Promise<GunView[]> {
  const ks = moderatedKshetras(actor)
  if (ks !== null && ks.length === 0) return []
  let q = adminDb().collection(COL.guns).where('status', '==', 'pending') as FirebaseFirestore.Query
  if (ks !== null) q = q.where('kshetra', 'in', ks) // Firestore 'in' takes 30 values; there are fewer Kshetras than that
  const snap = await q.orderBy('createdAt').limit(100).get()
  // Not ones they wrote or that are about them: someone else has to review those.
  return hydrate(actor, snap.docs.map((d) => d.data() as GunDoc).filter((g) => g.authorId !== actor.id && g.subjectId !== actor.id))
}

/** Approve a ગુણ, or send it back to its writer saying what to change. Sent back is stored as
 * 'rejected'; editing it puts it in the queue again (editGun). */
export async function reviewGun(actor: Actor, id: string, approve: boolean, reason: string | null): Promise<void> {
  if (!approve && !reason) throw new GunError('Say what the writer should change')
  const ref = adminDb().collection(COL.guns).doc(id)
  let approvedAuthorId: string | null = null
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const g = snap.data() as GunDoc | undefined
    if (!g) throw new GunError('ગુણ not found')
    if (!canModerate(actor, g.kshetra)) throw new GunError('Not authorized')
    if (actor.id === g.authorId || actor.id === g.subjectId) throw new GunError('You cannot review a ગુણ you wrote or that is about you')
    if (g.status !== 'pending') throw new GunError('This ગુણ was already reviewed')
    tx.update(
      ref,
      approve
        ? { status: 'approved', approvedAt: new Date().toISOString(), reviewedBy: actor.id, rejectReason: null, postPointsAwarded: true }
        : { status: 'rejected', reviewedBy: actor.id, rejectReason: reason },
    )
    if (approve && !g.postPointsAwarded) approvedAuthorId = g.authorId
  })
  // The author earns Rajipo for sharing a ગુણ only once it clears moderation, and only the first
  // time (postPointsAwarded) — an edit sends it back for re-review. Run after the transaction
  // commits: the gun doc and the author's user doc don't need to change atomically together.
  if (approvedAuthorId) await awardRajipo(approvedAuthorId, GUN_POST_POINTS)
}

/** The subject can hide an approved Gun about them, or show it again. */
export async function setHidden(actor: Actor, id: string, hidden: boolean): Promise<void> {
  const ref = adminDb().collection(COL.guns).doc(id)
  await adminDb().runTransaction(async (tx) => {
    const snap = await tx.get(ref)
    const g = snap.data() as GunDoc | undefined
    if (!g || !canHideGun(actor, g)) throw new GunError('Not authorized')
    tx.update(ref, { status: hidden ? 'hidden' : 'approved' })
  })
}

// ---------- Edit / Delete ----------

/** The author can edit their own ગુણ's text at any time except while it's hidden. One that was
 * sent back, or one that was already approved, goes to the moderators again — otherwise an
 * approved ગુણ could be rewritten into anything and stay public. Otherwise its status is
 * untouched: a pending one stays pending, with editedAt marking that it changed, same as a
 * WhatsApp "edited" tag. */
export async function editGun(actor: Actor, id: string, body: string): Promise<GunStatus> {
  const ref = adminDb().collection(COL.guns).doc(id)
  return adminDb().runTransaction(async (tx) => {
    const g = (await tx.get(ref)).data() as GunDoc | undefined
    if (!g || !canEditGun(actor, g)) throw new GunError('Not authorized')
    if (g.status === 'hidden') throw new GunError('This ગુણ was hidden by the person it is about, so it can’t be edited')
    if (g.status === 'rejected') {
      tx.update(ref, { body, status: 'pending', rejectReason: null, reviewedBy: null })
      return 'pending'
    }
    if (g.status === 'approved') {
      // postPointsAwarded stays true here (it's already set from the earlier approval), but set
      // it explicitly too: a gun approved before that field existed could otherwise be edited
      // and re-approved for a second Rajipo award.
      tx.update(ref, { body, status: 'pending', approvedAt: null, reviewedBy: null, postPointsAwarded: true })
      return 'pending'
    }
    tx.update(ref, { body, editedAt: new Date().toISOString() })
    return g.status
  })
}

/** The author can delete their own ગુણ outright: the doc, its praises/comments
 * subcollections, and its attached photo blob (if any). */
export async function deleteGun(actor: Actor, id: string): Promise<void> {
  const ref = adminDb().collection(COL.guns).doc(id)
  const snap = await ref.get()
  const g = snap.data() as GunDoc | undefined
  if (!g || !canEditGun(actor, g)) throw new GunError('Not authorized')
  // Otherwise post -> approve -> delete keeps the points for a ગુણ nobody can see.
  if (g.postPointsAwarded) await awardRajipo(g.authorId, -GUN_POST_POINTS)
  if (g.photoPath) {
    await del(g.photoPath).catch(() => {
      /* blob already gone, or the delete call itself failed — not worth blocking the gun's own deletion over */
    })
  }
  await adminDb().recursiveDelete(ref)
}

// ---------- Praise ----------

/**
 * Toggle praise. The doc ID (= actor's uid) makes double-praise from the same person
 * impossible; the transaction below covers only that actor's own praiseRef/user docs, never
 * the gun doc itself — on a popular post, many different people can praise it in the same
 * moment, and none of those requests need to contend with each other over one shared
 * document (a real failure mode under real concurrent usage, not just a single tester).
 */
export async function togglePraise(actor: Actor, id: string, praise: boolean): Promise<{ praiseCount: number; praised: boolean }> {
  const gunRef = adminDb().collection(COL.guns).doc(id)
  const praiseRef = gunRef.collection(SUBCOL.praises).doc(actor.id)
  const actorRef = adminDb().collection(COL.users).doc(actor.id)

  // Just a gate, read outside the transaction below — keeping the gun doc out of it means
  // this never contends with anyone else praising the same post at the same time.
  const gunSnap = await gunRef.get()
  const g = gunSnap.data() as GunDoc | undefined
  if (!g || g.status !== 'approved') throw new GunError('This ગુણ is not available')

  const delta = await adminDb().runTransaction(async (tx) => {
    const [praiseSnap, actorSnap] = await Promise.all([tx.get(praiseRef), tx.get(actorRef)])
    let d = 0
    if (praise && !praiseSnap.exists) {
      tx.set(praiseRef, { createdAt: new Date().toISOString() })
      d = 1
    } else if (!praise && praiseSnap.exists) {
      tx.delete(praiseRef)
      d = -1
    }
    if (d !== 0) {
      // The person praising earns the Rajipo (and loses it again if they un-praise) — same
      // toggle, same amount, so spamming praise on/off nets zero instead of farming points.
      const actorUser = actorSnap.data() as UserDoc | undefined
      if (actorUser) {
        const amount = d * GUN_PRAISE_POINTS
        tx.update(actorRef, { rajipo: FieldValue.increment(amount), ...rajipoAwardPatch(actorUser, utcDateKey(new Date()), amount) })
      }
    }
    return d
  })
  // A plain atomic increment, applied outside the transaction above — Firestore applies
  // concurrent increments to the same field without needing snapshot isolation, so this
  // alone never contends with everyone else praising the same post at the same moment.
  if (delta !== 0) await gunRef.update({ praiseCount: FieldValue.increment(delta) })
  return { praiseCount: g.praiseCount + delta, praised: praise }
}

// ---------- Comments ----------

export interface GunComment {
  id: string
  body: string
  createdAt: string
  author: GunPerson
}

const COMMENT_PAGE_SIZE = 200

export async function getComments(actor: Actor, id: string): Promise<{ comments: GunComment[]; canDelete: boolean }> {
  const gunSnap = await adminDb().collection(COL.guns).doc(id).get()
  const g = gunSnap.data() as GunDoc | undefined
  if (!g || !canViewGun(actor, g)) throw new GunError('ગુણ not found')
  const snap = await adminDb().collection(COL.guns).doc(id).collection(SUBCOL.comments).orderBy('createdAt', 'asc').limit(COMMENT_PAGE_SIZE).get()
  const docs = snap.docs.map((d) => d.data() as GunCommentDoc)
  const userIds = [...new Set(docs.map((c) => c.authorId))]
  const userRefs = userIds.map((uid) => adminDb().collection(COL.users).doc(uid))
  const userDocs = userRefs.length ? await adminDb().getAll(...userRefs) : []
  const userById = new Map(userDocs.map((d) => [d.id, d.data() as UserDoc | undefined]))
  const comments = docs.map((c) => ({ id: c.id, body: c.body, createdAt: c.createdAt, author: toPerson(userById.get(c.authorId)) }))
  return { comments, canDelete: canModerate(actor, g.kshetra) }
}

/** Only on an approved ગુણ — same gate as praising it. */
export async function addComment(actor: Actor, id: string, body: string): Promise<GunComment> {
  const gunRef = adminDb().collection(COL.guns).doc(id)
  const [gunSnap, authorSnap] = await Promise.all([gunRef.get(), adminDb().collection(COL.users).doc(actor.id).get()])
  const g = gunSnap.data() as GunDoc | undefined
  if (!g || g.status !== 'approved') throw new GunError('This ગુણ is not available')
  const ref = gunRef.collection(SUBCOL.comments).doc()
  const doc: GunCommentDoc = { id: ref.id, authorId: actor.id, body, createdAt: new Date().toISOString() }
  // Comment points are paid once per person per ગુણ — otherwise spamming comments farms unlimited
  // Rajipo. create() fails if the marker already exists, so concurrent comments can't both pay.
  const firstComment = gunRef.collection(SUBCOL.commentRewards).doc(actor.id).create({ createdAt: doc.createdAt }).then(() => true, () => false)
  await Promise.all([
    ref.set(doc),
    gunRef.update({ commentCount: FieldValue.increment(1) }),
    firstComment.then((first) => (first ? awardRajipo(actor.id, GUN_COMMENT_POINTS) : undefined)),
  ])
  return { id: doc.id, body: doc.body, createdAt: doc.createdAt, author: toPerson(authorSnap.data() as UserDoc | undefined) }
}

/** A Kshetra admin (or app admin) can remove any comment on a ગુણ in their Kshetra —
 * same authority as reviewing the ગુણ itself. */
export async function deleteComment(actor: Actor, gunId: string, commentId: string): Promise<void> {
  const gunRef = adminDb().collection(COL.guns).doc(gunId)
  const gunSnap = await gunRef.get()
  const g = gunSnap.data() as GunDoc | undefined
  if (!g) throw new GunError('ગુણ not found')
  if (!canModerate(actor, g.kshetra)) throw new GunError('Not authorized')
  const commentRef = gunRef.collection(SUBCOL.comments).doc(commentId)
  const commentSnap = await commentRef.get()
  if (!commentSnap.exists) return
  await Promise.all([commentRef.delete(), gunRef.update({ commentCount: FieldValue.increment(-1) })])
}

/** All of a member's ગુણ, any status (except unapproved ones about the admin looking) — a Kshetra admin's context when reviewing someone, not just what's public. */
export async function getMemberGuns(actor: Actor, username: string, tab: 'received' | 'written'): Promise<GunView[]> {
  const memberSnap = await adminDb().collection(COL.users).where('usernameLower', '==', username.toLowerCase()).limit(1).get()
  const u = memberSnap.docs[0]?.data() as UserDoc | undefined
  if (!u) return []
  if (!canSeeMembers(actor, u.kshetra)) throw new GunError('Not authorized')
  const field = tab === 'received' ? 'subjectId' : 'authorId'
  const snap = await adminDb().collection(COL.guns).where(field, '==', u.uid).orderBy('createdAt', 'desc').limit(50).get()
  return hydrate(actor, snap.docs.map((d) => d.data() as GunDoc).filter((g) => canViewGun(actor, g)))
}

export interface ShareableGun {
  body: string
  author: { displayName: string; gender: Gender | null; avatarUrl: string | null }
  subject: { displayName: string; gender: Gender | null; avatarUrl: string | null }
}

/** Unauthenticated read for the share-card image route — only ever an already-public
 * (approved) ગુણ, the same thing anyone can already see in the feed. */
export async function getApprovedGunForShare(id: string): Promise<ShareableGun | null> {
  const snap = await adminDb().collection(COL.guns).doc(id).get()
  const g = snap.data() as GunDoc | undefined
  if (!g || g.status !== 'approved') return null
  const [authorSnap, subjectSnap] = await Promise.all([
    adminDb().collection(COL.users).doc(g.authorId).get(),
    g.subjectId ? adminDb().collection(COL.users).doc(g.subjectId).get() : Promise.resolve(undefined),
  ])
  const author = authorSnap.data() as UserDoc | undefined
  const subject = subjectSnap?.data() as UserDoc | undefined
  return {
    body: g.body,
    author: { displayName: author?.displayName ?? '[deleted]', gender: author?.gender ?? null, avatarUrl: author?.avatarUrl ?? null },
    subject: g.otherSubject
      ? { displayName: g.otherSubject.name, gender: null, avatarUrl: null }
      : { displayName: subject?.displayName ?? '[deleted]', gender: subject?.gender ?? null, avatarUrl: subject?.avatarUrl ?? null },
  }
}

/** Public counts for a profile header (approved Guns only). */
export async function getProfileCounts(profileUserId: string): Promise<{ received: number; praise: number; written: number }> {
  const [receivedSnap, writtenSnap] = await Promise.all([
    adminDb().collection(COL.guns).where('status', '==', 'approved').where('subjectId', '==', profileUserId).get(),
    adminDb().collection(COL.guns).where('status', '==', 'approved').where('authorId', '==', profileUserId).count().get(),
  ])
  const praise = receivedSnap.docs.reduce((n, d) => n + (d.data() as GunDoc).praiseCount, 0)
  return { received: receivedSnap.size, praise, written: writtenSnap.data().count }
}
