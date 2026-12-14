import { Award } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'

/** Progress to the next badge (by lifetime Rajipo), kept quiet: one row and a thin bar. */
export function BadgeStrip({ rajipo, stages }: { rajipo: number; stages: number[] }) {
  const sorted = [...stages].sort((a, b) => a - b)
  if (!sorted.length) return null
  const reached = tierIndex(rajipo, sorted)
  const nextIdx = reached + 1 < sorted.length ? reached + 1 : null
  const tierAt = (i: number) => BADGE_TIERS[Math.min(i, BADGE_TIERS.length - 1)]
  const prev = reached >= 0 ? sorted[reached] : 0
  const target = nextIdx !== null ? sorted[nextIdx] : prev
  const pct = nextIdx !== null ? Math.min(1, (rajipo - prev) / (target - prev)) : 1
  const current = reached >= 0 ? tierAt(reached) : null

  return (
    <section aria-label="Badges" className="mt-8 rounded-2xl border border-hairline p-4">
      <div className="flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-surface" style={current ? { color: current.color } : undefined}>
          <Award className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold">{current ? `${current.name} badge` : 'No badge yet'}</p>
          <p className="text-[14px] text-muted-foreground">
            {nextIdx !== null
              ? `${(target - rajipo).toLocaleString('en-IN')} Rajipo to ${tierAt(nextIdx).name}`
              : 'Every badge earned'}
          </p>
        </div>
        <span className="text-[13px] tabular-nums text-muted-foreground">
          {Math.max(reached + 1, 0)} of {sorted.length}
        </span>
      </div>
      {nextIdx !== null && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-surface" aria-hidden>
          <div className="h-full origin-left rounded-full bg-ink" style={{ transform: `scaleX(${pct})` }} />
        </div>
      )}
    </section>
  )
}
