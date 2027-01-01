import 'server-only'
import { randomUUID } from 'crypto'
import { put } from '@vercel/blob'
import { UserError } from '@/lib/dal/result'
import { adminDb, COL, type UserDoc } from '@/db'
import { nextUploadCount, utcDateKey, type Actor } from '@/lib/policy'

// Uploads go through a Server Action, which runs as a Vercel Function — those hard-cap the
// request body at 4.5MB by default, regardless of what Next's own bodySizeLimit allows (see
// next.config.js). Stay comfortably under that so a FUNCTION_PAYLOAD_TOO_LARGE at the platform
// layer never looks like a bug on our side.
const MAX_BYTES = 4 * 1024 * 1024
const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
}

/**
 * Uploads a ગુણ's attached photo to a *private* Vercel Blob and returns its
 * pathname — never a URL. A private blob has no link that works on its own;
 * reading it back always needs our BLOB_READ_WRITE_TOKEN server-side (see
 * app/api/gun-photo/[id]/route.ts), so a leaked/guessed link can't expose a
 * photo — only that route's own viewer check (the same one that gates the
 * ગુણ itself) can. The pathname is namespaced under the uploader's own uid so
 * lib/dal/guns.ts can reject anyone else's path being attached to a ગુણ.
 */
export async function uploadGunPhoto(actor: Actor, bytes: Buffer, contentType: string): Promise<string> {
  const ext = EXT_BY_TYPE[contentType]
  if (!ext) throw new UserError('Please attach a JPG, PNG, WEBP, or HEIC photo')
  if (bytes.byteLength > MAX_BYTES) throw new UserError('Photo is too large (max 4MB)')

  // Count before uploading, so a blocked request never stores anything. Uploads that never end up
  // on a ગુણ stay in the store (shortcut: no orphan cleanup; this cap bounds them — add a cleanup cron if storage grows).
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const today = utcDateKey(new Date())
  await adminDb().runTransaction(async (tx) => {
    const u = (await tx.get(userRef)).data() as UserDoc | undefined
    const next = nextUploadCount(u?.uploadDay, u?.uploadCount, today)
    if (next === null) throw new UserError('You have uploaded many photos today — please try again tomorrow')
    tx.update(userRef, { uploadDay: today, uploadCount: next })
  })

  const pathname = `guns/${actor.id}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
  const blob = await put(pathname, bytes, { access: 'private', contentType, addRandomSuffix: false })
  return blob.pathname
}
