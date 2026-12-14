import { Award, Lock } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import { cn } from '@/lib/utils'

/** Badges earned by lifetime Rajipo: the set, and progress to the next one. */
export function BadgeStrip({ rajipo, stages }: { rajipo: number; stages: number[] }) {
  const sorted = [...stages].sort((a, b) => a - b)
  if (!sorted.length) return null
  const reached = tierIndex(rajipo, sorted)
  const nextIdx = reached + 1 < sorted.length ? reached + 1 : null
  const tierAt = (i: number) => BADGE_TIERS[Math.min(i, BADGE_TIERS.length - 1)]
  const prev = reached >= 0 ? sorted[reached] : 0
  const target = nextIdx !== null ? sorted[nextIdx] : prev
  const pct = nextIdx !== null ? Math.min(1, (rajipo - prev) / (target - prev)) : 1

  return (
    <section aria-label="Badges" className="mt-8 rounded-2xl bg-white p-4 shadow-[0_1px_2px_rgba(31,25,21,0.06),0_8px_24px_-16px_rgba(31,25,21,0.18)] ring-1 ring-hairline">
      <div className="flex items-baseline justify-between">
        <h2 className="text-[18px] font-extrabold">Badges</h2>
        <span className="text-[13px] font-semibold tabular-nums text-muted-foreground">
          {Math.max(reached + 1, 0)}/{sorted.length}
        </span>
      </div>
      <ol className="mt-3 grid grid-cols-6 gap-1">
        {sorted.map((m, i) => {
          const t = tierAt(i)
          const earned = i <= reached
          const isNext = i === nextIdx
          return (
            <li key={m} className="flex flex-col items-center gap-1.5" title={`${t.name}: ${m.toLocaleString('en-IN')} Rajipo`}>
              <span
                className={cn(
                  'flex h-11 w-11 items-center justify-center rounded-full transition-colors',
                  earned ? 'text-white shadow-[inset_0_-3px_0_rgba(0,0,0,0.15)]' : isNext ? 'border-2 border-dashed border-[#d4cbc4] bg-surface text-ink-soft' : 'bg-surface text-[#c3b8b0]',
                )}
                style={earned ? { backgroundColor: t.color } : undefined}
              >
                {earned || isNext ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
              </span>
              <span className={cn('text-[11px]', earned ? 'font-semibold text-foreground' : 'text-muted-foreground')}>{t.name}</span>
            </li>
          )
        })}
      </ol>
      {nextIdx !== null ? (
        <>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div className="h-full origin-left rounded-full bg-gradient-to-r from-[#ff9a5c] to-kesar" style={{ transform: `scaleX(${pct})` }} />
          </div>
          <p className="mt-2 text-[13px] text-muted-foreground">
            <span className="font-semibold text-foreground">{(target - rajipo).toLocaleString('en-IN')}</span> Rajipo to {tierAt(nextIdx).name}
          </p>
        </>
      ) : (
        <p className="mt-3 text-[13px] text-muted-foreground">Every badge earned.</p>
      )}
    </section>
  )
}
