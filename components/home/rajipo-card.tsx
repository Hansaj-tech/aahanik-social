import { StreakFlame } from '@/components/streak-flame'
import { cn } from '@/lib/utils'

/** A circle with 12 soft waves round its edge. */
const petalRing = (r: number) =>
  Array.from({ length: 120 }, (_, i) => {
    const t = (i * 3 * Math.PI) / 180
    const q = r * (1 + 0.055 * Math.cos(12 * t))
    return `${(60 + q * Math.sin(t)).toFixed(2)},${(60 - q * Math.cos(t)).toFixed(2)}`
  }).join(' ')

/** The first thing on home: the person's Rajipo as the one big number, with what the day has added
 * to it, and the streak badge in the corner. Under them, the day's Aahanik with one bar per main task. */
export function RajipoCard({
  rajipo,
  earned,
  streak,
  label,
  done,
  total,
  none,
}: {
  rajipo: number
  earned: string | null
  streak: number
  label: string
  done: number
  total: number
  /** Reported as "No Aahanik". */
  none: boolean
}) {
  return (
    <section aria-label="Your Rajipo" className="relative overflow-hidden rounded-2xl bg-[linear-gradient(135deg,#d0430c,#9e2800)] p-4 text-white">
      <svg viewBox="0 0 120 120" aria-hidden className="pointer-events-none absolute -right-29 -top-30 h-80 w-80">
        {[56, 40, 25].map((r, i) => (
          <polygon key={r} points={petalRing(r)} fill="#fff" fillOpacity={[0.05, 0.06, 0.07][i]} />
        ))}
      </svg>
      <h1 className="relative">
        {/* As tall as the streak badge, so the two share a line. */}
        <span className="-mt-1 flex h-7 items-center font-sans text-caption font-normal text-white/95">Rajipo</span>
        <span className="flex flex-wrap items-center gap-x-2.5">
          <span className="font-display text-display tabular-nums">{rajipo.toLocaleString('en-IN')}</span>
          {earned && <span className="whitespace-nowrap rounded-full bg-white/10 px-2.5 py-0.5 font-sans text-caption font-medium tabular-nums">{earned}</span>}
        </span>
      </h1>
      {streak > 0 && (
        <p className="absolute right-3 top-3 flex h-7 items-center gap-1 whitespace-nowrap rounded-full bg-white pl-2 pr-2.5 text-caption font-medium text-[#1c1c1e]">
          <StreakFlame className="h-[18px] w-auto" />
          <span className="tabular-nums">
            {streak} {streak === 1 ? 'day' : 'days'}
            <span className="sr-only"> in a row</span>
          </span>
        </p>
      )}
      <p className="relative mt-3 flex items-baseline justify-between gap-3">
        <span className="text-caption text-white/95">{label}</span>
        <span className="text-body font-semibold tabular-nums">{none ? 'None, recorded' : `${done} of ${total}`}</span>
      </p>
      <div aria-hidden className="relative mt-1.5 flex gap-1">
        {Array.from({ length: total }, (_, i) => (
          <span key={i} className={cn('h-2 flex-1 rounded-full transition-colors duration-200 ease-[var(--ease-out)]', i < done ? 'bg-white' : 'bg-white/25')} />
        ))}
      </div>
    </section>
  )
}
