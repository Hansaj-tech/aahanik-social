import { Suspense } from 'react'
import { GoogleSignInButton } from '@/components/auth/google-sign-in-button'

export default function SignInPage() {
  return (
    <div className="flex min-h-dvh flex-col bg-orange-600">
      <div className="flex flex-1 flex-col items-center justify-center px-6 pb-8 pt-16">
        <div className="mb-6 flex h-28 w-28 items-center justify-center rounded-full bg-white/20 shadow-2xl ring-4 ring-white/20">
          <div className="flex h-24 w-24 items-center justify-center overflow-hidden rounded-full bg-white">
            <img src="/icon.svg" alt="" className="h-full w-full object-cover" />
          </div>
        </div>

        <h1 className="mb-2 text-4xl font-bold tracking-tight text-white">Aahanik</h1>
        <p className="text-center text-base leading-relaxed text-orange-100">Daily Aahanik tracker &amp; ગુણ</p>
        <p className="mt-1 text-sm text-orange-200">॥ Jai Swaminarayan ॥</p>

        <div className="mt-8 flex gap-2">
          {[0, 1, 2].map((i) => (
            <div key={i} className={`rounded-full bg-white ${i === 1 ? 'h-2 w-6' : 'h-2 w-2 opacity-50'}`} />
          ))}
        </div>
      </div>

      <div className="rounded-t-[2rem] bg-white px-6 pb-10 pt-8 shadow-2xl">
        <p className="mb-1 text-center text-lg font-semibold text-orange-900">Begin Your Aahanik</p>
        <p className="mb-8 text-center text-sm text-orange-400">Track your daily sadhana and share ગુણ with your Kshetra</p>

        <Suspense fallback={null}>
          <GoogleSignInButton />
        </Suspense>

        <p className="mt-5 text-center text-xs leading-relaxed text-orange-300">
          By continuing, you agree to track your
          <br />
          daily spiritual activities with devotion
        </p>
      </div>
    </div>
  )
}
