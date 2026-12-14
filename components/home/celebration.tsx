'use client'

import { Flame } from 'lucide-react'
import { Mala } from '@/components/mala'

// Fixed petal directions so server and client agree and the burst looks even.
const PETALS = Array.from({ length: 18 }, (_, i) => {
  const a = (i / 18) * Math.PI * 2
  const r = 120 + (i % 3) * 40
  return { dx: `${Math.round(Math.cos(a) * r)}px`, dy: `${Math.round(Math.sin(a) * r)}px`, rot: `${(i * 47) % 360}deg`, delay: `${(i % 4) * 40}ms` }
})

/** The one celebration moment: all main tasks done for the day. */
export function Celebration({ total, streak, onClose }: { total: number; streak: number; onClose: () => void }) {
  return (
    <div role="dialog" aria-modal="true" aria-label="Today’s Aahanik is complete" className="fixed inset-0 z-50 flex items-center justify-center bg-[#2b1712]/55 px-6" onClick={onClose}>
      {PETALS.map((p, i) => (
        <span
          key={i}
          className="petal"
          style={{ ['--dx' as string]: p.dx, ['--dy' as string]: p.dy, ['--rot' as string]: p.rot, animationDelay: p.delay }}
          aria-hidden
        />
      ))}
      <div className="celebrate-card w-full max-w-sm rounded-3xl border-2 border-b-[6px] border-[#d98a0a] bg-white px-6 pb-6 pt-5 text-center" onClick={(e) => e.stopPropagation()}>
        <div className="flex justify-center">
          <Mala done={Array.from({ length: total }, () => true)} size={150} />
        </div>
        <h2 className="mt-1 text-[30px] font-extrabold">Aahanik complete</h2>
        <p className="mt-1 text-[16px] text-muted-foreground">All {total} done today. Jai Swaminarayan!</p>
        <p className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-genda-soft px-4 py-2 font-display text-[18px] font-extrabold">
          <Flame className="h-5 w-5 fill-genda text-[#e8900c]" />
          {streak}-day streak
        </p>
        <button
          type="button"
          onClick={onClose}
          autoFocus
          style={{ ['--lip' as string]: 'var(--kesar-deep)' }}
          className="press mt-5 flex h-12 w-full items-center justify-center rounded-2xl bg-kesar text-[16px] font-semibold text-white"
        >
          Continue
        </button>
      </div>
    </div>
  )
}
