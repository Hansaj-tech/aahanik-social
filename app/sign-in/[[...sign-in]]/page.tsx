import type { Viewport } from 'next'
import { Suspense } from 'react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'
import { SignInArt } from '@/components/auth/sign-in-art'

export const viewport: Viewport = {
  themeColor: [
    { media: '(prefers-color-scheme: light)', color: '#ffffff' },
    { media: '(prefers-color-scheme: dark)', color: '#000000' },
  ],
}

export default function SignInPage() {
  return (
    <main className="flex min-h-dvh flex-col items-center bg-background px-6 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(24px,env(safe-area-inset-top))] dark:bg-surface">
      {/* One centred group; a little more space below it than above. */}
      <div className="flex-[3]" />
      <div className="flex w-full max-w-sm flex-col items-center text-center">
        <img src="/aahanik-navbar-light.svg" alt="Aahanik" className="h-10 dark:hidden" />
        <img src="/aahanik-navbar-dark.svg" alt="Aahanik" className="hidden h-10 dark:block" />
        <div className="mt-6 flex w-full justify-center"><SignInArt /></div>
        <h1 className="mt-10 text-display text-ink">Your daily Aahanik</h1>
        <p className="mt-2 text-balance text-body text-muted-foreground">Track your sadhana. Share ગુણ with friends.</p>
        <div className="mt-8 w-full">
          <Suspense fallback={<div className="h-14" />}>
            <GoogleSignInButton />
          </Suspense>
        </div>
      </div>
      <div className="flex-[4]" />
    </main>
  )
}
