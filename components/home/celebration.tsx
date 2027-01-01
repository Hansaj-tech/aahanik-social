'use client'

import { useState } from 'react'
import { SuperMedal } from '@/components/home/super-medal'
import { Heading } from 'react-aria-components'
import { Button } from '@/components/base/buttons/button'
import { Sheet } from '@/components/sheet'

const KEY = 'aahanik-celebrated'
const PETAL_COLORS = ['#ffb648', '#ff7d92', '#8fa8ff', '#7ed39b', '#ffd84d']

/** A handful of petals, each with its own fall: randomized once per celebration, not re-rolled on re-render. */
export function PetalShower() {
  const [petals] = useState(() =>
    Array.from({ length: 14 }, (_, i) => ({
      id: i,
      left: 4 + Math.random() * 92,
      size: 8 + Math.random() * 8,
      delay: Math.random() * 450,
      duration: 1800 + Math.random() * 900,
      drift: -28 + Math.random() * 56,
      color: PETAL_COLORS[i % PETAL_COLORS.length],
    })),
  )
  return (
    <div aria-hidden className="petal-shower pointer-events-none absolute inset-0 overflow-hidden">
      {petals.map((p) => (
        <span
          key={p.id}
          className="petal"
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.size,
              background: p.color,
              animationDelay: `${p.delay}ms`,
              animationDuration: `${p.duration}ms`,
              '--drift': `${p.drift}px`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  )
}

/** True the first time it is called for a date, so re-ticking the last task does not celebrate again. */
export function shouldCelebrate(date: string): boolean {
  try {
    if (window.localStorage.getItem(KEY) === date) return false
    window.localStorage.setItem(KEY, date)
  } catch {
    /* storage blocked: celebrate anyway */
  }
  return true
}

/** Shown once a day, when the last main task is ticked. */
export function Celebration({
  isOpen,
  total,
  bonus,
  onClose,
}: {
  isOpen: boolean
  total: number
  /** Extra Rajipo this 100% day earned on top of each task's own points, 0 if none is configured. */
  bonus: number
  onClose: () => void
}) {
  return (
    <Sheet
      isOpen={isOpen}
      onClose={onClose}
      className="[background:var(--gradient-joy)]"
      action={
        <Button size="lg" onPress={onClose} className="w-full">
          Continue
        </Button>
      }
    >
      <PetalShower />
      <div className="relative flex min-h-full flex-col items-center justify-center text-center">
        <Heading slot="title" className="relative z-10 text-[calc(40*var(--pt))] font-bold leading-[1.1] font-display">
          Super day
        </Heading>
        <p className="relative z-10 mt-2 text-body text-ink-soft">
          All {total} Aahanik done
          {bonus > 0 && <span className="block font-medium text-brand-900 dark:text-[#ffcda3]">+{bonus} bonus Rajipo</span>}
        </p>
        <SuperMedal className="mt-4 h-60 w-60" />
      </div>
    </Sheet>
  )
}
