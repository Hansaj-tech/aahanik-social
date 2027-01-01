import 'server-only'
import { createHash } from 'crypto'
import { cache } from 'react'
import { cookies } from 'next/headers'
import { redirect } from 'next/navigation'
import { adminAuth, adminDb, COL, type UserDoc } from '@/db'
import { addRevokedSession, type Actor } from '@/lib/policy'

export type CurrentUser = UserDoc

const SESSION_COOKIE = 'session'

/**
 * Resolve the signed-in Firebase session cookie to our user doc. Cached per
 * request. This (not proxy.ts) is the security boundary: every DAL entry
 * point calls it. proxy.ts only checks cookie *presence* (Edge runtime can't
 * verify a Firebase session cookie — that needs Node crypto), so this is
 * where the real check happens.
 */
export const getSession = cache(async (): Promise<{ uid: string | null; user: CurrentUser | null }> => {
  const cookie = (await cookies()).get(SESSION_COOKIE)?.value
  if (!cookie) return { uid: null, user: null }
  let uid: string
  try {
    // checkRevoked: false — the revocation check is an extra network round trip to
    // Google on every single request, which was a major contributor to app-wide
    // navigation lag. Without it, a cookie is still rejected on local signature/expiry
    // failure, but an admin-initiated kick (ban, forced sign-out) won't take effect
    // until the cookie's own 14-day expiry (app/api/auth/session/route.ts's
    // EXPIRES_IN) instead of immediately. Accepted trade-off: there's no "kick now"
    // admin action yet that this would otherwise make instant.
    const decoded = await adminAuth().verifySessionCookie(cookie, false)
    uid = decoded.uid
  } catch (err) {
    // A present-but-unverifiable cookie silently bounces the user back to
    // /sign-in with no trace of why — log it so a systemic cause (bad admin
    // credentials, a project mismatch) is visible in the server logs instead
    // of looking identical to an ordinary expired/invalid cookie.
    console.error('getSession: verifySessionCookie failed', err)
    return { uid: null, user: null }
  }
  const snap = await adminDb().collection(COL.users).doc(uid).get()
  const user = (snap.data() as CurrentUser | undefined) ?? null
  // Signed out on this device (revokeSession below): a copied cookie stops working now, not in 14 days.
  // Checked against the user doc this already reads — no extra round trip, unlike checkRevoked.
  const hash = cookieHash(cookie)
  if (user?.revokedSessions?.some((e) => e.endsWith(`:${hash}`))) return { uid: null, user: null }
  return { uid, user }
})

function cookieHash(cookie: string): string {
  return createHash('sha256').update(cookie).digest('hex')
}

/** Sign-out: remember this cookie as dead until it would have expired anyway. Only this device is
 * signed out — other devices' sessions are untouched. A no-op for an invalid cookie or no profile. */
export async function revokeSession(cookie: string): Promise<void> {
  const decoded = await adminAuth().verifySessionCookie(cookie, false).catch(() => null)
  if (!decoded) return
  const ref = adminDb().collection(COL.users).doc(decoded.uid)
  await adminDb().runTransaction(async (tx) => {
    const u = (await tx.get(ref)).data() as CurrentUser | undefined
    if (!u) return
    tx.update(ref, { revokedSessions: addRevokedSession(u.revokedSessions, `${decoded.exp}:${cookieHash(cookie)}`, Math.floor(Date.now() / 1000)) })
  })
}

export class AuthError extends Error {
  constructor(message = 'Not authorized') {
    super(message)
    this.name = 'AuthError'
  }
}

/** For pages: redirect when signed out or not onboarded. */
export async function requireUserPage(): Promise<CurrentUser> {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (!user) redirect('/onboarding')
  return user
}

/** For server actions: throw instead of redirecting. */
export async function requireUser(): Promise<CurrentUser> {
  const { user } = await getSession()
  if (!user) throw new AuthError('Please sign in')
  return user
}

export function toActor(u: CurrentUser): Actor {
  return { id: u.uid, role: u.role, kshetra: u.kshetra, adminKshetras: u.adminKshetras }
}
