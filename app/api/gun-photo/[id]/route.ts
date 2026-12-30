import { NextRequest } from 'next/server'
import { get } from '@vercel/blob'
import { requireUser, toActor } from '@/lib/dal/session'
import { getGun } from '@/lib/dal/guns'
import { docId } from '@/app/actions/schemas'

/**
 * Serves a ગુણ's attached photo from its private Vercel Blob. The blob itself
 * has no public URL — reading it always comes through here, which re-checks
 * the exact same visibility rule (getGun -> canViewGun) the ગુણ itself is
 * gated by. A pending/rejected/hidden ગુણ's photo is therefore only ever
 * visible to the same people who can see the ગુણ, same as today, never a
 * link that keeps working once that changes.
 */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  if (!docId.safeParse(id).success) return new Response('Not found', { status: 404 })

  const me = await requireUser().catch(() => null)
  if (!me) return new Response('Unauthorized', { status: 401 })

  const gun = await getGun(toActor(me), id)
  if (!gun?.photoPath) return new Response('Not found', { status: 404 })

  const blob = await get(gun.photoPath, { access: 'private' }).catch(() => null)
  if (!blob) return new Response('Not found', { status: 404 })

  // private, not public/s-maxage: this response's validity depends on who's asking,
  // so it must never be cached anywhere shared — only in the requester's own browser.
  return new Response(blob.stream, {
    headers: {
      'Content-Type': blob.blob.contentType || 'application/octet-stream',
      'Cache-Control': 'private, max-age=300',
    },
  })
}
