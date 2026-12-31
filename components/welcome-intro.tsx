'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/base/buttons/button'
import { AahanikTab, StreakIcon, Heart, LeaderboardTab } from '@/components/icons'
import { useThemePref, type ThemePref } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

type Step =
  | { kind: 'info'; icon: typeof AahanikTab; title: string; body: string }
  | { kind: 'theme' }

function buildSteps(hasHashtags: boolean): Step[] {
  return [
    {
      kind: 'info',
      icon: AahanikTab,
      title: 'Your daily Aahanik',
      body: 'Tick off your daily sadhana — Pooja, Mala, Vanchan and more — each day from the Home tab.',
    },
    {
      kind: 'info',
      icon: StreakIcon,
      title: 'Rajipo & your streak',
      body: 'Every task earns Rajipo. Your streak counts the days in a row you record something, even “No Aahanik”. Do every main task and you earn the gold Super day badge.',
    },
    {
      kind: 'info',
      icon: Heart,
      title: 'Share a ગુણ',
      body:
        'Noticed a friend doing seva quietly, or staying patient when it was hard? Write it down as a ગુણ — it goes to your Kshetra admin for a quick approval, then shows up on their profile and the Feed.' +
        (hasHashtags ? ' Tag it with a hashtag so others can find it in the Feed.' : ''),
    },
    {
      kind: 'info',
      icon: LeaderboardTab,
      title: 'Your Kshetra',
      body: 'You belong to a Kshetra community. See how everyone is doing together on the Leaderboard tab.',
    },
    { kind: 'theme' },
  ]
}

const THEME_OPTIONS: { id: ThemePref; label: string; swatch: string }[] = [
  { id: 'light', label: 'Light', swatch: '#F8F5F0' },
  { id: 'dark', label: 'Dark', swatch: '#0A0B0E' },
  { id: 'system', label: 'Match device', swatch: 'linear-gradient(135deg, #F8F5F0 50%, #0A0B0E 50%)' },
]

/** The intro's last step: pick Light Luxe or Dark Obsidian Luxe before the first Home view. */
function ThemeStep() {
  const [pref, choose] = useThemePref()
  return (
    <div className="flex flex-col items-center text-center">
      <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600">☾</span>
      <h1 className="mt-6 text-display font-display">Make it yours</h1>
      <p className="mt-3 max-w-[40ch] text-body text-muted-foreground">Choose how Aahanik looks. You can change this anytime in Settings.</p>
      <div className="mt-6 flex gap-3">
        {THEME_OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => choose(o.id)}
            className={cn(
              'flex w-24 flex-col items-center gap-2 rounded-2xl border-2 p-3 transition-colors duration-150',
              pref === o.id ? 'border-brand-700' : 'border-hairline',
            )}
          >
            <span aria-hidden className="h-10 w-10 rounded-full border border-hairline" style={{ background: o.swatch }} />
            <span className="text-caption font-medium">{o.label}</span>
          </button>
        ))}
      </div>
    </div>
  )
}

/** A short, one-time carousel shown right after onboarding, before the first Home view. */
export function WelcomeIntro({ hasHashtags = false }: { hasHashtags?: boolean }) {
  const router = useRouter()
  const [i, setI] = useState(0)
  const [STEPS] = useState(() => buildSteps(hasHashtags))
  const step = STEPS[i]
  const last = i === STEPS.length - 1

  return (
    <div className="flex min-h-dvh flex-col justify-between px-6 py-10">
      <div />
      {step.kind === 'theme' ? (
        <ThemeStep />
      ) : (
        <div className="flex flex-col items-center text-center">
          <span className="flex h-20 w-20 items-center justify-center rounded-full bg-brand-50 text-brand-600">
            <step.icon aria-hidden weight="fill" className="h-10 w-10" />
          </span>
          <h1 className="mt-6 text-display font-display">{step.title}</h1>
          <p className="mt-3 max-w-[40ch] text-body text-muted-foreground">{step.body}</p>
        </div>
      )}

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
