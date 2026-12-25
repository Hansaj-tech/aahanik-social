import { NextRequest, NextResponse } from 'next/server'
import { adminAuth } from '@/lib/firebase-admin'
import { syncGoogleAvatar } from '@/lib/dal/users'

const SESSION_COOKIE = 'session'
const EXPIRES_IN = 14 * 24 * 60 * 60 * 1000 // 14 days, matches Firebase's own cap

// Mints an HttpOnly session cookie from a freshly-obtained Firebase ID token.
// Called right after signInWithPopup resolves on the client. Node runtime
// only (firebase-admin needs Node crypto) — proxy.ts can't do this itself.
export async function POST(request: NextRequest) {
  const { idToken } = await request.json().catch(() => ({ idToken: undefined }))
  if (typeof idToken !== 'string' || !idToken) {
    return NextResponse.json({ error: 'Missing idToken' }, { status: 400 })
  }
  try {
    const decoded = await adminAuth().verifyIdToken(idToken)
    void syncGoogleAvatar(decoded.uid, (decoded.picture as string | undefined) ?? null).catch((err) => console.error('syncGoogleAvatar failed', err))
    const sessionCookie = await adminAuth().createSessionCookie(idToken, { expiresIn: EXPIRES_IN })
    const res = NextResponse.json({ ok: true })
    res.cookies.set(SESSION_COOKIE, sessionCookie, {
      maxAge: EXPIRES_IN / 1000,
      httpOnly: true,
      secure: true,
      sameSite: 'lax',
      path: '/',
    })
    return res
  } catch (err) {
    console.error('session route failed', err)
    return NextResponse.json({ error: 'Invalid token' }, { status: 401 })
  }
}

export async function DELETE() {
  const res = NextResponse.json({ ok: true })
  res.cookies.set(SESSION_COOKIE, '', { maxAge: 0, path: '/' })
  return res
}
