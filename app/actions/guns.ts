'use server'

import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { checkBotId } from 'botid/server'
import { requireUser, toActor } from '@/lib/dal/session'
import { addComment, createGun, deleteComment, deleteGun, editGun, getComments, getFeed, reviewGun, setHidden, togglePraise, type GunComment, type GunView } from '@/lib/dal/guns'
import { searchUsers, listKshetraMembers, type PublicUser } from '@/lib/dal/users'
import { uploadGunPhoto } from '@/lib/dal/uploads'
import { run, UserError, type Result } from '@/lib/dal/result'
import { GUN_OTHER_PERSON_TYPES } from '@/lib/constants'
import { feedQuery, gunBody, gunCommentBody, hashtag, username, docId } from './schemas'

/**
 * BotID makes its own network call to Vercel's bot-protection API on every single
 * invocation. That's a real external dependency in the hot path of every post/comment/
 * praise/edit action — and under real concurrent usage (many people acting at the same
 * moment, each triggering their own call) a transient hiccup there — a slow response, a
 * rate limit, a cold-start timing issue with the OIDC token — becomes far more likely,
 * and previously an uncaught failure here was indistinguishable from a real app error.
 * Bot-blocking is defense in depth, not core functionality, so a verification failure
 * fails open (allows the request) instead of breaking a legitimate user's action; a
 * genuine, sustained block (`isBot: true`) still throws.
 */
async function assertHuman() {
  let verification: Awaited<ReturnType<typeof checkBotId>>
  try {
    verification = await checkBotId()
  } catch (e) {
    console.error('[assertHuman] checkBotId failed, allowing the request through', e)
    return
  }
  if (verification.isBot) throw new UserError('Request blocked')
}

// A private Vercel Blob pathname (e.g. "guns/{uid}/169...-ab12cd.jpg"), never a URL —
// lib/dal/guns.ts's createGun still checks it's actually this actor's own upload.
// Exactly one of subjectUsername / otherSubject is expected — createGun itself is the
// source of truth on that (it throws if the real-user path is taken with no username).
const createSchema = z.object({
  subjectUsername: username.nullable().optional(),
  otherSubject: z
    .object({ type: z.enum(GUN_OTHER_PERSON_TYPES), name: z.string().trim().min(1, 'Enter a name').max(60) })
    .nullable()
    .optional(),
  body: gunBody,
  photoPath: z.string().min(1).max(300).nullable().optional(),
  // One of config/app's gunHashtags presets — createGun rejects anything else.
  hashtag: hashtag.nullable().optional(),
})

export async function createGunAction(input: z.input<typeof createSchema>): Promise<Result<{ id: string }>> {
  return run(async () => {
    await assertHuman()
    const me = await requireUser()
    const data = createSchema.parse(input)
    const res = await createGun(toActor(me), data)
    revalidatePath(`/u/${me.username}`)
    return res
  })
}

export async function uploadGunPhotoAction(formData: FormData): Promise<Result<{ path: string }>> {
  return run(async () => {
    await assertHuman()
    const me = await requireUser()
    const file = formData.get('photo')
    if (!(file instanceof File)) throw new UserError('No photo received')
    const bytes = Buffer.from(await file.arrayBuffer())
    const path = await uploadGunPhoto(toActor(me), bytes, file.type)
    return { path }
  })
}

export async function searchUsersAction(q: string): Promise<Result<PublicUser[]>> {
  return run(async () => {
    const me = await requireUser()
    return searchUsers(toActor(me), z.string().max(40).parse(q))
  })
}

export async function listKshetraMembersAction(): Promise<Result<PublicUser[]>> {
  return run(async () => {
    const me = await requireUser()
    return listKshetraMembers(toActor(me))
  })
}

export async function loadFeedAction(input: z.input<typeof feedQuery>): Promise<Result<{ items: GunView[]; hasMore: boolean }>> {
  return run(async () => {
    const me = await requireUser()
    return getFeed(toActor(me), feedQuery.parse(input))
  })
}

export async function praiseAction(id: string, praise: boolean): Promise<Result<{ praiseCount: number; praised: boolean }>> {
  return run(async () => {
    await assertHuman()
    const me = await requireUser()
    const res = await togglePraise(toActor(me), docId.parse(id), z.boolean().parse(praise))
    revalidatePath('/feed') // also clears remembered pages, so the heart is right after switching tabs
    return res
  })
}

export async function hideGunAction(id: string, hidden: boolean): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await setHidden(toActor(me), docId.parse(id), z.boolean().parse(hidden))
    revalidatePath(`/u/${me.username}`)
    revalidatePath(`/gun/${id}`)
    return undefined
  })
}

const editSchema = z.object({ id: docId, body: gunBody })

export async function editGunAction(input: z.input<typeof editSchema>): Promise<Result<GunView['status']>> {
  return run(async () => {
    await assertHuman()
    const me = await requireUser()
    const { id, body } = editSchema.parse(input)
    const status = await editGun(toActor(me), id, body)
    revalidatePath('/feed')
    revalidatePath('/admin')
    revalidatePath(`/gun/${id}`)
    revalidatePath(`/u/${me.username}`)
    return status
  })
}

export async function deleteGunAction(id: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const gunId = docId.parse(id)
    await deleteGun(toActor(me), gunId)
    revalidatePath('/feed')
    revalidatePath(`/u/${me.username}`)
    return undefined
  })
}

export async function getCommentsAction(id: string): Promise<Result<{ comments: GunComment[]; canDelete: boolean }>> {
  return run(async () => {
    const me = await requireUser()
    return getComments(toActor(me), docId.parse(id))
  })
}

const commentSchema = z.object({ id: docId, body: gunCommentBody })

export async function addCommentAction(input: z.input<typeof commentSchema>): Promise<Result<GunComment>> {
  return run(async () => {
    await assertHuman()
    const me = await requireUser()
    const { id, body } = commentSchema.parse(input)
    const res = await addComment(toActor(me), id, body)
    revalidatePath('/feed')
    revalidatePath(`/gun/${id}`)
    return res
  })
}

export async function deleteCommentAction(gunId: string, commentId: string): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    await deleteComment(toActor(me), docId.parse(gunId), docId.parse(commentId))
    revalidatePath('/feed')
    revalidatePath(`/gun/${gunId}`)
    return undefined
  })
}

const reviewSchema = z.object({
  id: docId,
  approve: z.boolean(),
  reason: z.string().trim().max(280).nullable().optional(),
})

export async function reviewGunAction(input: z.input<typeof reviewSchema>): Promise<Result> {
  return run(async () => {
    const me = await requireUser()
    const { id, approve, reason } = reviewSchema.parse(input)
    await reviewGun(toActor(me), id, approve, approve ? null : reason || null)
    revalidatePath('/admin')
    revalidatePath('/feed')
    // The author lands on this exact page right after submitting ("Sent for approval" →
    // /gun/{id}) and may well still be on it, or come back to it, before this clears on its
    // own (staleTimes caches it for 3 minutes) — without this it can look like the review
    // never happened.
    revalidatePath(`/gun/${id}`)
    return undefined
  })
}
