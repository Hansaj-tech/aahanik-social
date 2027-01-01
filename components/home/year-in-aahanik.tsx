'use client'

import { useState } from 'react'
import { Heading } from 'react-aria-components'
import { toast } from 'sonner'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { PetalShower } from '@/components/home/celebration'
import { CakeIcon, Heart, PenLine, Share, SparkleIcon, StreakIcon, X, type IconProps } from '@/components/icons'
import { BADGE_TIERS } from '@/lib/constants'
import { shareImage } from '@/lib/share-image'
import type { YearInAahanikData } from '@/lib/dal/year-in-aahanik'
import { withBhai } from '@/lib/format'
import { cn } from '@/lib/utils'

interface Slide {
  icon: (props: IconProps) => React.JSX.Element
  kicker: string
  big?: string
  bigSuffix?: string
  headline: string
  sub: string
}

/** Shown once, the moment a member opens the app on their own birthday (gated server-side in
 * app/(app)/(home)/page.tsx by birthMonthDay + lastCelebratedBirthdayYear, same ratchet pattern
 * as components/home/badge-celebration.tsx) — a tappable, Stories-style recap of their calendar
 * year so far: tap the right of the card to advance, the left to go back. */
export function YearInAahanikCelebration({ data, firstName, onClose }: { data: YearInAahanikData | null; firstName: string; onClose: () => void }) {
  const [i, setI] = useState(0)
  const [sharing, setSharing] = useState(false)
  if (!data) return null
  const tier = data.tierIndex >= 0 ? BADGE_TIERS[Math.min(data.tierIndex, BADGE_TIERS.length - 1)] : null

  const slides: Slide[] = [
    {
      icon: CakeIcon,
      kicker: 'Aahanik wishes you a',
      headline: `Happy Birthday, ${withBhai(firstName)}! 🎉`,
      sub: 'Here’s your year in Aahanik — one year older, and look how far you’ve come.',
    },
    {
      icon: StreakIcon,
      kicker: 'You showed up',
      big: data.tasksCompleted.toLocaleString('en-IN'),
      bigSuffix: 'tasks',
      headline: 'Aahanik tasks completed this year',
      sub: 'Aarti, Mansi, Vanchan and more, ticked off one day at a time.',
    },
    {
      icon: PenLine,
      kicker: 'You noticed the good in others',
      big: data.gunsWritten.toLocaleString('en-IN'),
      bigSuffix: 'ગુણ',
      headline: 'ગુણ you wrote about people around you',
      sub: 'Every one of them made someone’s day a little better.',
    },
    {
      icon: Heart,
      kicker: 'Your Kshetra noticed you back',
      big: data.gunsReceived.toLocaleString('en-IN'),
      bigSuffix: 'ગુણ',
      headline: 'ગુણ written about you this year',
      sub: `${data.praiseReceived.toLocaleString('en-IN')} ${data.praiseReceived === 1 ? 'person' : 'people'} tapped Praise on them.`,
    },
    {
      icon: StreakIcon,
      kicker: 'Consistency',
      big: data.bestStreak.toLocaleString('en-IN'),
      bigSuffix: data.bestStreak === 1 ? 'day' : 'days',
      headline: 'Your best streak this year',
      sub: `Plus ${data.perfectDays} full 100% Aahanik day${data.perfectDays === 1 ? '' : 's'} — every task, done.`,
    },
    {
      icon: SparkleIcon,
      kicker: 'Rajipo earned',
      big: data.rajipoEarned.toLocaleString('en-IN'),
      headline: tier ? `You’re at the ${tier.name} tier ${tier.emoji}` : 'Building toward your first badge',
      sub: data.kshetraRank ? `#${data.kshetraRank} of ${data.kshetraSize} in ${data.kshetra} by lifetime Rajipo.` : `${data.rajipo.toLocaleString('en-IN')} Rajipo total so far.`,
    },
  ]

  const last = i === slides.length - 1
  const slide = slides[i]
  const Icon = slide.icon

  const share = async () => {
    setSharing(true)
    const ok = await shareImage(`/api/share-card/me?variant=wrapped&year=${data.year}`, 'aahanik-year.png', `My year in Aahanik ${data.year}`)
    setSharing(false)
    if (!ok) toast.error('Could not share right now')
  }

  return (
    <ModalOverlay isOpen onOpenChange={(open) => !open && onClose()} isDismissable className="bg-black/40 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-none">
      <Modal className="max-w-sm overflow-hidden rounded-[24px] [background:var(--gradient-joy)] sm:rounded-[24px]">
        <Dialog className="relative flex min-h-[70dvh] flex-col p-0 text-center text-white sm:min-h-[560px]">
          <PetalShower />

          {/* Tap zones sit behind the (non-positioned) slide content below, but behind the
              (explicitly positioned) header/footer above them — so a tap anywhere on the
              text advances the story, while the close/share/done buttons still work. */}
          <div className="absolute inset-0 flex">
            <button type="button" aria-label="Previous" className="h-full flex-1" onClick={() => setI((n) => Math.max(0, n - 1))} />
            <button type="button" aria-label="Next" className="h-full flex-[2]" onClick={() => setI((n) => Math.min(slides.length - 1, n + 1))} />
          </div>

          <div className="relative z-10 flex gap-1 px-4 pt-4">
            {slides.map((_, idx) => (
              <div key={idx} className="h-[3px] flex-1 overflow-hidden rounded-full bg-white/30">
                <span className={cn('block h-full rounded-full bg-white', idx < i ? 'w-full' : idx === i ? 'story-bar-fill' : 'w-0')} />
              </div>
            ))}
          </div>
          <div className="relative z-10 flex items-center justify-between px-4 pt-3">
            <Heading slot="title" className="text-caption font-semibold text-white/90">
              Your Year in Aahanik
            </Heading>
            <button type="button" onClick={onClose} aria-label="Close" className="flex h-7 w-7 items-center justify-center rounded-full bg-white/20">
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex flex-1 flex-col items-center justify-center gap-3 px-7 pb-8 pt-4">
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-white/15">
              <Icon className="h-8 w-8" />
            </div>
            <p className="text-caption font-semibold uppercase tracking-wide text-white/85">{slide.kicker}</p>
            {slide.big && (
              <p className="font-display text-[56px] font-extrabold leading-none tracking-tight tabular-nums">
                {slide.big}
                {slide.bigSuffix && <span className="ml-1.5 text-heading font-bold text-white/90">{slide.bigSuffix}</span>}
              </p>
            )}
            <h2 className="max-w-[26ch] text-heading font-display font-bold leading-snug">{slide.headline}</h2>
            <p className="max-w-[30ch] text-body text-white/90">{slide.sub}</p>
          </div>

          {last && (
            <div className="relative z-10 px-6 pb-6">
              <button
                type="button"
                onClick={share}
                disabled={sharing}
                className="flex h-12 w-full items-center justify-center gap-2 rounded-full bg-white text-body font-medium text-ink outline-white transition-transform duration-150 active:scale-[0.98] disabled:opacity-60"
              >
                <Share className="h-[18px] w-[18px]" />
                {sharing ? 'Preparing…' : 'Share my year'}
              </button>
              <button
                type="button"
                onClick={onClose}
                className="mt-2 flex h-11 w-full items-center justify-center rounded-full bg-white/15 text-body font-medium text-white transition-transform duration-150 active:scale-[0.98]"
              >
                Done
              </button>
            </div>
          )}
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
