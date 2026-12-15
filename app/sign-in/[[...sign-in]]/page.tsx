import { Suspense } from 'react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'

/** Google sign-in only — dark, rectangular "control panel" treatment, not the
 * soft saffron bottom-sheet look of the sibling Firebase app. */
export default function SignInPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center bg-ink px-4 py-10">
      <div className="w-full max-w-sm border border-ink-soft/60 bg-ink p-8">
        <div className="mb-10 flex items-center gap-3 border-b border-ink-soft/40 pb-6">
          <span className="h-2 w-2 bg-brand-700" aria-hidden="true" />
          <span className="font-display text-small uppercase tracking-[0.3em] text-white/70">Aahanik</span>
        </div>
        <h1 className="font-display text-display text-white">Sign in</h1>
        <p className="mt-2 text-body text-white/50">
          Daily sadhana tracking &amp; ગુણ — authenticate to continue
        </p>
        <div className="mt-8">
          <Suspense fallback={null}>
            <GoogleSignInButton />
          </Suspense>
        </div>
        <p className="mt-6 text-center text-small uppercase tracking-[0.1em] text-white/30">॥ Jai Swaminarayan ॥</p>
      </div>
    </main>
  )
}
