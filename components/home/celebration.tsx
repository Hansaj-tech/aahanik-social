'use client'

import { useState } from 'react'
import { FullDayIcon, StreakIcon } from '@/components/icons'
import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { ProgressRing } from '@/components/progress-ring'

const KEY = 'aahanik-celebrated'
const PETAL_COLORS = ['#f5a623', '#ffffff', '#fdebc8']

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
    <div aria-hidden className="petal-shower pointer-events-none absolute inset-0 overflow-hidden rounded-[24px]">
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
  streak,
  bonus,
  onClose,
}: {
  isOpen: boolean
  total: number
  streak: number
  /** Extra Rajipo this 100% day earned on top of each task's own points, 0 if none is configured. */
  bonus: number
  onClose: () => void
}) {
  return (
    <ModalOverlay isOpen={isOpen} onOpenChange={(open) => !open && onClose()} isDismissable className="bg-black/40 pb-[calc(16px+env(safe-area-inset-bottom))] backdrop-blur-none">
      <Modal className="max-w-sm rounded-[24px] [background:var(--gradient-joy)] sm:rounded-[24px]">
        <Dialog className="relative overflow-hidden p-6 text-center text-white">
          <PetalShower />
          <div className="relative">
            <div className="flex justify-center">
              <ProgressRing value={1} size={112} stroke={10} color="#ffffff">
                <FullDayIcon className="h-16 w-16 text-genda" />
              </ProgressRing>
            </div>
            <Heading slot="title" className="mt-4 text-display font-display">
              Super day
            </Heading>
            <p className="mt-1 text-body text-white/90">100% Aahanik, all {total} done. Jai Swaminarayan.</p>
            {bonus > 0 && (
              <p className="mt-3 inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-body font-medium text-white">
                +{bonus} bonus Rajipo
              </p>
            )}
            <p className="mt-4 inline-flex items-center gap-2 text-body text-white/90">
              <StreakIcon aria-hidden className="h-4 w-4 text-genda" />
              <span>
                <span className="font-medium text-white">{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
              </span>
            </p>
            <button
              type="button"
              onClick={onClose}
              autoFocus
              className="mt-6 flex h-12 w-full items-center justify-center rounded-full bg-white text-body font-medium text-ink outline-white transition-transform duration-150 active:scale-[0.98]"
            >
              Continue
            </button>
          </div>
        </Dialog>
      </Modal>
    </ModalOverlay>
  )
}
