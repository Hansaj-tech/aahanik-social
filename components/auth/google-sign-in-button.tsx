'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getRedirectResult, signInWithPopup, signInWithRedirect, type UserCredential } from 'firebase/auth'
import { auth, googleProvider } from '@/lib/firebase'
import { safeRedirectPath } from '@/lib/policy'

/** True when Firebase's sign-in pages are served from this very site. Only then can the whole page go
 * to Google and back, which needs no second tab. Elsewhere (previews, localhost) a pop-up is used. */
const servedFromHere = () => auth.config.authDomain === window.location.host

const MESSAGE: Record<string, string> = {
  'auth/popup-blocked': 'Your browser blocked the sign-in window. Allow pop-ups for this site and try again.',
  'auth/popup-closed-by-user': 'The sign-in window was closed before it finished. Please try again.',
  'auth/cancelled-popup-request': 'The sign-in window was closed before it finished. Please try again.',
  'auth/network-request-failed': 'No connection. Check your internet and try again.',
}
const messageFor = (e: unknown) => MESSAGE[(e as { code?: string })?.code ?? ''] ?? 'Sign-in failed. Please try again.'

export function GoogleSignInButton() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const [pending, startTransition] = useTransition()
  const [error, setError] = useState<string | null>(null)

  const finish = useCallback(
    async (cred: UserCredential) => {
      const idToken = await cred.user.getIdToken()
      const res = await fetch('/api/auth/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken }),
      })
      if (!res.ok) throw new Error('Sign-in failed')
      router.push(safeRedirectPath(searchParams.get('redirect_url')))
      router.refresh()
    },
    [router, searchParams],
  )

  // Back from Google after a full-page sign-in.
  useEffect(() => {
    if (!servedFromHere()) return
    startTransition(async () => {
      try {
        const cred = await getRedirectResult(auth)
        if (cred) await finish(cred)
      } catch (e) {
        console.error(e)
        setError(messageFor(e))
      }
    })
  }, [finish])

  function handleClick() {
    setError(null)
    startTransition(async () => {
      try {
        if (servedFromHere()) await signInWithRedirect(auth, googleProvider)
        else await finish(await signInWithPopup(auth, googleProvider))
      } catch (e) {
        console.error(e)
        setError(messageFor(e))
      }
    })
  }

  return (
    <div>
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className="flex h-14 w-full items-center justify-center gap-3 rounded-full border border-outline bg-transparent text-body font-semibold text-ink transition-[background-color,transform] duration-150 ease-[var(--ease-out)] hover:bg-surface-elevated active:scale-[0.98] disabled:cursor-not-allowed disabled:opacity-60"
      >
        {pending ? <Spinner /> : <GoogleMark />}
        {pending ? 'Signing in…' : 'Continue with Google'}
      </button>
      {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}
    </div>
  )
}

function Spinner() {
  return (
    <svg className="h-5 w-5 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.37 0 0 5.37 0 12h4Z" />
    </svg>
  )
}

function GoogleMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" className="shrink-0" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335" />
    </svg>
  )
}
