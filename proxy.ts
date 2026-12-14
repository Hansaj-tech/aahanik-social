import { NextResponse } from 'next/server'
import { clerkMiddleware, createRouteMatcher } from '@clerk/nextjs/server'

// Convenience redirects only. Authorization is enforced in the Data Access
// Layer (lib/dal/*) on every read and write, never here.
const isPublic = createRouteMatcher(['/sign-in(.*)'])

export default clerkMiddleware(
  async (auth, req) => {
    if (isPublic(req)) return
    const { userId } = await auth()
    if (!userId) {
      const url = new URL('/sign-in', req.url)
      if (req.method === 'GET') url.searchParams.set('redirect_url', req.nextUrl.pathname + req.nextUrl.search)
      return NextResponse.redirect(url)
    }
  },
  {
    contentSecurityPolicy: {
      strict: true,
      directives: {
        // Admins can set guru images by https URL.
        'img-src': ['self', 'data:', 'blob:', 'https:'],
        'frame-ancestors': ['none'],
        'object-src': ['none'],
        'base-uri': ['self'],
        'form-action': ['self'],
        'connect-src': ['https://va.vercel-scripts.com'],
        'script-src': ['https://va.vercel-scripts.com'],
      },
    },
  },
)

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    '/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)',
    '/(api|trpc)(.*)',
  ],
}
