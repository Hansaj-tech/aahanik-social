import { Suspense } from 'react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'

export default function SignInPage() {
  return (
    <div className="flex min-h-dvh flex-col items-center justify-center bg-surface px-6 py-10">
      <div className="w-full max-w-sm">
        <div className="flex flex-col items-center text-center">
          <img src="/icon.svg" alt="" className="h-20 w-20 rounded-[20px] shadow-lg" />
          <h1 className="mt-5 font-display text-display text-ink">Aahanik</h1>
          <p className="mt-1 text-body text-muted-foreground">Daily Aahanik tracker &amp; ગુણ</p>
        </div>

        <div className="mt-8 rounded-[20px] border border-hairline bg-background p-6 shadow-card">
          <p className="mb-1 text-center text-heading font-display text-ink">Begin your Aahanik</p>
          <p className="mb-6 text-center text-caption text-muted-foreground">Track your daily sadhana and share ગુણ with your Kshetra</p>

          <Suspense fallback={null}>
            <GoogleSignInButton />
          </Suspense>

          <p className="mt-5 text-center text-xs leading-relaxed text-muted-foreground">
            By continuing, you agree to track your daily spiritual activities with devotion
          </p>
        </div>

        <p className="mt-6 text-center text-caption text-muted-foreground">॥ Jai Swaminarayan ॥</p>
      </div>
    </div>
  )
}
