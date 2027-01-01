'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { PetalShower } from '@/components/home/celebration'
import { CakeIcon } from '@/components/icons'
import { Sheet } from '@/components/sheet'
import { shareImage } from '@/lib/share-image'
import type { YearInAahanikData } from '@/lib/dal/year-in-aahanik'
import { politeFirstName } from '@/lib/format'
import { cn } from '@/lib/utils'

const num = (n: number) => n.toLocaleString('en-IN')
const day = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
const plural = (n: number, one: string) => `${num(n)} ${one}${n === 1 ? '' : 's'}`

/** Shown once, when someone opens the app on their birthday (decided in app/(app)/(home)/page.tsx):
 * their year from the last birthday to this one, one number at a time. */
export function YearInAahanikCelebration({ data, onClose }: { data: YearInAahanikData; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [sharing, setSharing] = useState(false)

  const slides = [
    { big: null, line: `Happy birthday, ${politeFirstName(data)}`, sub: `Your Aahanik since ${day(data.from)}` },
    { big: data.tasksCompleted, line: 'Aahanik done', sub: data.perfectDays > 0 ? `With ${plural(data.perfectDays, 'Super day')}` : null },
    { big: data.bestStreak, line: data.bestStreak === 1 ? 'day in a row' : 'days in a row', sub: 'Your longest streak' },
    { big: data.gunsWritten, line: 'ગુણ you wrote', sub: 'About the good you saw in others' },
    { big: data.gunsReceived, line: 'ગુણ about you', sub: data.praiseReceived > 0 ? `Praised ${plural(data.praiseReceived, 'time')}` : null },
    { big: data.rajipoEarned, line: 'Rajipo earned', sub: `#${data.kshetraRank} of ${data.kshetraSize} in ${data.kshetra}, lifetime` },
    // Nothing is said about what they didn't do.
  ].filter((s) => s.big !== 0)
  const slide = slides[i]
  const last = i === slides.length - 1

  const share = async () => {
    setSharing(true)
    const ok = await shareImage(`/api/share-card/me?variant=year&year=${data.year}`, 'aahanik-year.png', 'My year in Aahanik')
    setSharing(false)
    if (!ok) toast.error('Could not share right now')
  }

  return (
    <Sheet
      title="Your year in Aahanik"
      isOpen
      onClose={onClose}
      withX
      className="[background:var(--gradient-joy)]"
      action={
        // Someone with an empty year gets the birthday wish, and a Done.
        slides.length > 1 && (
          <Button size="lg" onPress={last ? share : () => setI(i + 1)} isDisabled={sharing} className="w-full">
            {!last ? 'Next' : sharing ? 'Preparing…' : 'Share my year'}
          </Button>
        )
      }
    >
      {i === 0 && <PetalShower />}
      <div className="relative flex min-h-full flex-col">
        {slides.length > 1 && (
          <div role="img" aria-label={`${i + 1} of ${slides.length}`} className="flex gap-1">
            {slides.map((s, n) => (
              <span key={s.line} className={cn('h-1 flex-1 rounded-full', n <= i ? 'bg-brand-600' : 'bg-ink/15')} />
            ))}
          </div>
        )}
        <div aria-live="polite" key={i} className="story-slide flex flex-1 flex-col items-center justify-center text-center">
          {slide.big === null ? (
            <CakeIcon className="mb-4 h-16 w-16 text-brand-600" />
          ) : (
            <p className="font-display text-[calc(72*var(--pt))] font-bold leading-none tabular-nums">{num(slide.big)}</p>
          )}
          <p className="mt-2 max-w-[18ch] text-balance font-display text-title font-bold">{slide.line}</p>
          {slide.sub && <p className="mt-2 text-body text-ink-soft">{slide.sub}</p>}
        </div>
        {/* Like a story: tap the left to go back, the rest to go on. The button below does the same job. */}
        <button type="button" aria-label="Back" disabled={i === 0} onClick={() => setI(i - 1)} className="absolute inset-y-0 left-0 w-1/3" />
        <button type="button" aria-hidden tabIndex={-1} disabled={last} onClick={() => setI(i + 1)} className="absolute inset-y-0 right-0 w-2/3" />
      </div>
    </Sheet>
  )
}
