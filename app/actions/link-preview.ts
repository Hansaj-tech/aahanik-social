'use server'

import { z } from 'zod'
import { adminDb, COL } from '@/db'
import { requireUser } from '@/lib/dal/session'
import { run, UserError, type Result } from '@/lib/dal/result'

export interface LinkPreview {
  url: string
  title: string | null
  image: string | null
}

const urlSchema = z.string().trim().url().max(500)

function metaContent(html: string, ...keys: string[]): string | null {
  for (const key of keys) {
    // Order-agnostic: a meta tag's property/name and content attributes can appear in either order.
    const re = new RegExp(`<meta[^>]*(?:property|name)=["']${key}["'][^>]*content=["']([^"']*)["']|<meta[^>]*content=["']([^"']*)["'][^>]*(?:property|name)=["']${key}["']`, 'i')
    const m = html.match(re)
    const val = m?.[1] ?? m?.[2]
    if (val) return val.replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  }
  return null
}

/** Fetches a task link's Open Graph title/image server-side — avoids CORS the browser would
 * hit fetching another site directly, and lets the response be cached across every member who
 * has the same task link. */
export async function getLinkPreviewAction(urlInput: string): Promise<Result<LinkPreview>> {
  return run(async () => {
    await requireUser()
    const url = urlSchema.parse(urlInput)
    // Only ever fetch a link an admin put on an active task (or a lib/vanchan-links.ts reading
    // link, fixed host) — never an arbitrary URL, or this is an open SSRF proxy.
    if (!url.startsWith('https://www.anirdesh.com/')) {
      const match = await adminDb().collection(COL.activities).where('link', '==', url).where('active', '==', true).limit(1).get()
      if (match.empty) throw new UserError('No preview for this link')
    }
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; AahanikBot/1.0)' },
      next: { revalidate: 86400 }, // Link previews rarely change; refetch once a day at most.
      signal: AbortSignal.timeout(5000),
    })
    if (!res.ok) return { url, title: null, image: null }
    const html = (await res.text()).slice(0, 100_000) // og: tags are always near the top of <head>
    const title = metaContent(html, 'og:title', 'twitter:title')
    const image = metaContent(html, 'og:image', 'twitter:image')
    return { url, title, image: image ? new URL(image, url).toString() : null }
  })
}
