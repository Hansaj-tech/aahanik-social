'use client'

import { useCallback, useEffect, useState, useTransition } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { getRedirectResult, signInWithPopup, signInWithRedirect, type UserCredential } from 'firebase/auth'
import { Google_Sans } from 'next/font/google'
import { auth, googleProvider } from '@/lib/firebase'
import { safeRedirectPath } from '@/lib/policy'

/** Google's button asks for its own font. Used nowhere else. */
const googleSans = Google_Sans({ subsets: ['latin'], weight: '500' })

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
      {/* Google's pill button, light and dark, at 1.2 times its size (40 high, 20 logo, 10 gap, 14/20 text).
          The colours, font and logo are theirs: developers.google.com/identity/branding-guidelines */}
      <button
        type="button"
        onClick={handleClick}
        disabled={pending}
        className={`${googleSans.className} flex h-12 w-full items-center justify-center gap-3 rounded-full border border-[#747775] bg-white px-3.5 text-body text-[#1f1f1f] transition-[background-color,scale] duration-150 ease-(--ease-out) active:scale-[0.98] active:bg-[#f2f2f2] disabled:cursor-not-allowed disabled:opacity-60 dark:border-[#8e918f] dark:bg-[#131314] dark:text-[#e3e3e3] dark:active:bg-[#2a2a2b]`}
      >
        {pending ? <Spinner /> : <img src="/google-g.png" alt="" width={24} height={24} className="h-6 w-6 shrink-0" />}
        {pending ? 'Signing in…' : 'Continue with Google'}
      </button>
      {error && <p className="mt-3 text-center text-sm text-destructive">{error}</p>}
    </div>
  )
}

function Spinner() {
  return (
    <svg className="h-6 w-6 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 0 1 8-8V0C5.37 0 0 5.37 0 12h4Z" />
    </svg>
  )
}
