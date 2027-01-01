'use client'

import { useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/base/buttons/button'
import { BACKFILL_DAYS } from '@/lib/constants'
import { cn } from '@/lib/utils'

const SLIDES = [
  { pin: 'super-day', title: 'Your daily Aahanik', body: `Tick what you did today. Missed a day? You can fill in the last ${BACKFILL_DAYS}.` },
  { pin: 'streak-7', title: 'Rajipo and streak', body: 'Every task earns Rajipo. Record each day to keep your streak going.' },
  { pin: 'gun-1', title: 'Share a ગુણ', body: 'Saw something good in a friend? Write it down for everyone to see.' },
]

/** Three swipeable pages shown once, right after sign-up, before the first home view. */
export function WelcomeIntro() {
  const router = useRouter()
  const track = useRef<HTMLDivElement>(null)
  const [i, setI] = useState(0)
  const last = i === SLIDES.length - 1

  const next = () => {
    if (last) return router.push('/')
    const el = track.current!
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    el.scrollTo({ left: (i + 1) * el.clientWidth, behavior: still ? 'instant' : 'smooth' })
  }

  return (
    <main className="flex min-h-dvh flex-col bg-background pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))] dark:bg-surface">
      <button type="button" onClick={() => router.push('/')} className={cn('min-h-11 self-end px-4 text-body text-muted-foreground active:opacity-60', last && 'invisible')}>
        Skip
      </button>
      <div
        ref={track}
        onScroll={(e) => setI(Math.round(e.currentTarget.scrollLeft / e.currentTarget.clientWidth))}
        className="scrollbar-hide flex flex-1 snap-x snap-mandatory overflow-x-auto"
      >
        {SLIDES.map((s, n) => (
          <section key={s.pin} aria-label={`${n + 1} of ${SLIDES.length}`} className="flex w-full shrink-0 snap-center snap-always flex-col items-center justify-center px-6 text-center">
            <img src={`/medals/${s.pin}-large.webp`} alt="" draggable={false} className={cn('aspect-square w-[min(60%,32dvh)]', n === 0 && 'pin-land')} />
            <h1 className="mt-8 text-display text-ink">{s.title}</h1>
            <p className="mt-2 max-w-[30ch] text-balance text-body text-muted-foreground">{s.body}</p>
          </section>
        ))}
      </div>
      <div className="mx-auto flex w-full max-w-md flex-col gap-6 px-4">
        <div className="flex justify-center gap-2" aria-hidden>
          {SLIDES.map((s, n) => (
            <span key={s.pin} className={cn('h-2 w-2 rounded-full transition-colors duration-200', n === i ? 'bg-brand-600' : 'bg-ink/15')} />
          ))}
        </div>
        <Button size="lg" className="w-full" onPress={next}>
          {last ? 'Start' : 'Next'}
        </Button>
      </div>
    </main>
  )
}
