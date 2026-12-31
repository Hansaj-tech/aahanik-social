import { NextResponse, type NextRequest } from 'next/server'

// Convenience redirects only. Authorization is enforced in the Data Access
// Layer (lib/dal/*) on every read and write, never here — this only checks
// that a "session" cookie is *present*. It can't verify it cryptographically
// (that needs firebase-admin's Node crypto; this runs on the Edge runtime),
// so a forged cookie would pass this check and still be rejected by
// lib/dal/session.ts's getSession() on the actual request.
const PUBLIC_PATHS = ['/sign-in']

export default function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl
  // Firebase's own sign-in pages (next.config.mjs rewrites): needed before anyone is signed in,
  // and our Content-Security-Policy would block their scripts.
  if (pathname.startsWith('/__/')) return NextResponse.next()

  const isDev = process.env.NODE_ENV === 'development'
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64')
  const cspHeader = `
    default-src 'self';
    script-src 'self' 'nonce-${nonce}' 'strict-dynamic' https://va.vercel-scripts.com${isDev ? " 'unsafe-eval'" : ''};
    style-src 'self' 'unsafe-inline';
    img-src 'self' data: blob: https:;
    font-src 'self';
    object-src 'none';
    frame-src 'self' https://aahanik-social.firebaseapp.com https://www.youtube.com https://www.youtube-nocookie.com;
    base-uri 'self';
    form-action 'self';
    frame-ancestors 'none';
    connect-src 'self' https://va.vercel-scripts.com https://identitytoolkit.googleapis.com https://securetoken.googleapis.com https://firebaseinstallations.googleapis.com https://fcmregistrations.googleapis.com;
    upgrade-insecure-requests;
  `.replace(/\s{2,}/g, ' ').trim()

  const requestHeaders = new Headers(req.headers)
  requestHeaders.set('x-nonce', nonce)
  requestHeaders.set('Content-Security-Policy', cspHeader)

  // API routes authenticate themselves (CRON_SECRET bearer for cron, the
  // session route is inherently pre-auth) — the cookie redirect below is
  // for page navigation only.
  const isApi = pathname.startsWith('/api/')
  const isPublic = isApi || PUBLIC_PATHS.some((p) => pathname === p || pathname.startsWith(p + '/'))
  if (!isPublic && !req.cookies.has('session')) {
    const url = new URL('/sign-in', req.url)
    if (req.method === 'GET') url.searchParams.set('redirect_url', pathname + req.nextUrl.search)
    return NextResponse.redirect(url)
  }

  const res = NextResponse.next({ request: { headers: requestHeaders } })
  res.headers.set('Content-Security-Policy', cspHeader)
  // Firebase's signInWithPopup needs the opener to allow popup
  // communication; Vercel's platform default otherwise blocks it.
  res.headers.set('Cross-Origin-Opener-Policy', 'same-origin-allow-popups')
  return res
}

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
