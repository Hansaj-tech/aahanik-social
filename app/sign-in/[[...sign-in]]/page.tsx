import Image from 'next/image'
import { SignIn } from '@clerk/nextjs'
import { ProgressRing } from '@/components/progress-ring'

export default function SignInPage() {
  return (
    <div className="grid min-h-dvh md:grid-cols-[1.1fr_1fr]">
      <section className="relative flex flex-col items-start justify-end gap-6 overflow-hidden bg-ink px-6 pb-10 pt-12 text-white md:justify-center md:px-14">
        <div aria-hidden className="pointer-events-none absolute -left-24 -top-24 h-80 w-80 rounded-full bg-kesar/25 blur-3xl" />
        <ProgressRing value={0.7} size={176} stroke={14} className="relative self-center md:self-start">
          <span className="flex h-[104px] w-[104px] items-center justify-center rounded-full bg-white">
            <Image src="/baps-logo.png" alt="BAPS Swaminarayan" width={72} height={72} className="object-contain" priority />
          </span>
        </ProgressRing>
        <div className="relative">
          <h1 className="text-[52px] font-extrabold leading-[1.02] text-white">Aahanik</h1>
          <p className="mt-3 max-w-[30ch] text-[19px] leading-snug text-white/70">Keep your daily Aahanik, and share the good you see in your friends.</p>
        </div>
      </section>
      <section className="flex items-start justify-center bg-white px-4 py-10 md:items-center">
        <SignIn />
      </section>
    </div>
  )
}
