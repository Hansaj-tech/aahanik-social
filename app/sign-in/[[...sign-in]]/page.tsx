import Image from 'next/image'
import { SignIn } from '@clerk/nextjs'
import { Mala } from '@/components/mala'

const SAMPLE = [true, true, true, true, true, true, true, false, false, false]

export default function SignInPage() {
  return (
    <div className="grid min-h-screen md:grid-cols-[1.1fr_1fr]">
      <section className="flex flex-col items-start justify-end gap-6 bg-kesar px-6 pb-10 pt-12 text-white md:justify-center md:px-14">
        <Mala done={SAMPLE} size={196} tone="kesar" className="self-center md:self-start">
          <span className="flex h-[92px] w-[92px] items-center justify-center rounded-full bg-white">
            <Image src="/baps-logo.png" alt="BAPS Swaminarayan" width={68} height={68} className="object-contain" priority />
          </span>
        </Mala>
        <div>
          <h1 className="text-[52px] font-extrabold leading-[1.02] text-white">Aahanik</h1>
          <p className="mt-3 max-w-[30ch] text-[19px] leading-snug text-white/90">
            Keep your daily Aahanik, and share the good you see in your friends.
          </p>
        </div>
      </section>
      <section className="flex items-start justify-center bg-white px-4 py-10 md:items-center">
        <SignIn />
      </section>
    </div>
  )
}
