'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/base/buttons/button'
import { AahanikTab, StreakIcon, Heart, LeaderboardTab } from '@/components/icons'
import { cn } from '@/lib/utils'

const STEPS = [
  {
    icon: AahanikTab,
    title: 'Your daily Aahanik',
    body: 'Tick off your daily sadhana — Pooja, Mala, Vanchan and more — each day from the Home tab.',
  },
  {
    icon: StreakIcon,
    title: 'Rajipo & your streak',
    body: 'Every task earns Rajipo. Your streak counts the days in a row you complete every one of them — a gold seal marks a 100% day.',
  },
  {
    icon: Heart,
    title: 'Share a ગુણ',
    body: 'Noticed a friend doing seva quietly, or staying patient when it was hard? Write it down as a ગુણ — it goes to your Kshetra admin for a quick approval, then shows up on their profile and the Feed.',
  },
  {
    icon: LeaderboardTab,
    title: 'Your Kshetra',
    body: 'You belong to a Kshetra community. See how everyone is doing together on the Leaderboard tab.',
  },
]

/** A short, one-time carousel shown right after onboarding, before the first Home view. */
export function WelcomeIntro() {
  const router = useRouter()
  const [i, setI] = useState(0)
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 py-10">
      <div />
      <div className="flex flex-col items-center text-center">
        <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600">
          <step.icon aria-hidden weight="fill" className="h-10 w-10" />
        </span>
        <h1 className="mt-6 text-display font-display">{step.title}</h1>
        <p className="mt-3 max-w-[40ch] text-body text-muted-foreground">{step.body}</p>
      </div>

      <div className="flex flex-col items-center gap-6">
        <div className="flex items-center gap-2" aria-hidden>
          {STEPS.map((_, idx) => (
            <span key={idx} className={cn('h-1.5 rounded-full transition-[width,background-color] duration-200', idx === i ? 'w-6 bg-brand-600' : 'w-1.5 bg-hairline')} />
          ))}
        </div>
        <Button
          className="h-12 w-full max-w-xs rounded-full text-body font-medium"
          onPress={() => (last ? router.push('/') : setI((n) => n + 1))}
        >
          {last ? "Let's start" : 'Next'}
        </Button>
        {!last && (
          <button type="button" onClick={() => router.push('/')} className="text-caption text-muted-foreground underline-offset-4 hover:underline">
            Skip
          </button>
        )}
      </div>
    </div>
  )
}
