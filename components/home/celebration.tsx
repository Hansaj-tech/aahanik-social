'use client'

import { Check, Flame } from 'lucide-react'
import { ProgressRing } from '@/components/progress-ring'

/** Shown once, when the last main task of the day is ticked. */
export function Celebration({ total, streak, onClose }: { total: number; streak: number; onClose: () => void }) {
  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Today’s Aahanik is complete"
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/40 p-4 sm:items-center"
      onClick={onClose}
    >
      <div className="celebrate-card w-full max-w-sm rounded-3xl bg-ink px-6 pb-6 pt-6 text-center text-white" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center">
          <ProgressRing value={1} size={112} stroke={10}>
            <Check className="h-10 w-10 text-white" strokeWidth={2.5} />
          </ProgressRing>
        </div>
        <h2 className="mt-4 text-[26px] font-extrabold">Aahanik complete</h2>
        <p className="mt-1 text-[15px] text-white/70">All {total} done today. Jai Swaminarayan.</p>
        <p className="mt-4 inline-flex items-center gap-1.5 text-[15px] text-white/80">
          <Flame className="h-4 w-4 text-kesar" />
          <span>
            <span className="font-semibold text-white">{streak}</span> day streak
          </span>
        </p>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          className="mt-6 flex h-12 w-full items-center justify-center rounded-xl bg-white text-[15px] font-semibold text-ink transition-transform duration-150 active:scale-[0.98]"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
