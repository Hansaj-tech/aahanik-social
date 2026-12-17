import 'server-only'
import { randomUUID } from 'crypto'
import { adminStorage } from '@/lib/firebase-admin'
import { UserError } from '@/lib/dal/result'
import type { Actor } from '@/lib/policy'

const MAX_BYTES = 8 * 1024 * 1024
const EXT_BY_TYPE: Record<string, string> = {
  'image/jpeg': 'jpg',
  'image/png': 'png',
  'image/webp': 'webp',
  'image/heic': 'heic',
  'image/heif': 'heif',
}

/**
 * Uploads a ગુણ's attached photo and returns a permanent download URL — the same
 * `firebasestorage.googleapis.com/...?alt=media&token=...` shape the client SDK's
 * getDownloadURL() produces, so it works regardless of the bucket's ACL mode.
 */
export async function uploadGunPhoto(actor: Actor, bytes: Buffer, contentType: string): Promise<string> {
  const ext = EXT_BY_TYPE[contentType]
  if (!ext) throw new UserError('Please attach a JPG, PNG, WEBP, or HEIC photo')
  if (bytes.byteLength > MAX_BYTES) throw new UserError('Photo is too large (max 8MB)')

  const token = randomUUID()
  const path = `guns/${actor.id}/${Date.now()}-${randomUUID().slice(0, 8)}.${ext}`
  const bucket = adminStorage()
  await bucket.file(path).save(bytes, {
    metadata: { contentType, metadata: { firebaseStorageDownloadTokens: token } },
  })
  return `https://firebasestorage.googleapis.com/v0/b/${bucket.name}/o/${encodeURIComponent(path)}?alt=media&token=${token}`
}
