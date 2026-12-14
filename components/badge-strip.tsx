import { Award, Lock } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import { cn } from '@/lib/utils'

/** Badge tiers earned by lifetime Rajipo, with progress to the next one. */
export function BadgeStrip({ rajipo, stages }: { rajipo: number; stages: number[] }) {
  const sorted = [...stages].sort((a, b) => a - b)
  const reached = tierIndex(rajipo, sorted)
  const next = sorted[reached + 1]
  const prev = reached >= 0 ? sorted[reached] : 0
  const pct = next ? Math.min(100, Math.round(((rajipo - prev) / (next - prev)) * 100)) : 100

  return (
    <section aria-label="Badges" className="border-t border-stone px-4 py-4">
      <div className="flex items-baseline justify-between gap-3">
        <h2 className="text-[17px] font-extrabold text-muted-foreground">Badges</h2>
        <p className="text-[14px] text-muted-foreground">
          {next ? (
            <>
              <strong className="font-extrabold text-foreground">{(next - rajipo).toLocaleString('en-IN')}</strong> Rajipo to{' '}
              {BADGE_TIERS[Math.min(reached + 1, BADGE_TIERS.length - 1)].name}
            </>
          ) : (
            'Every badge earned'
          )}
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-6 gap-1">
        {sorted.map((m, i) => {
          const tier = BADGE_TIERS[Math.min(i, BADGE_TIERS.length - 1)]
          const earned = i <= reached
          return (
            <li key={m} className="flex flex-col items-center gap-1" title={`${tier.name}: ${m.toLocaleString('en-IN')} Rajipo`}>
              <span
                className={cn('flex h-10 w-10 items-center justify-center rounded-full', earned ? 'text-white' : 'bg-muted text-muted-foreground/60')}
                style={earned ? { backgroundColor: tier.color } : undefined}
              >
                {earned ? <Award className="h-5 w-5" /> : <Lock className="h-4 w-4" />}
              </span>
              <span className={cn('text-[12px] font-medium', earned ? 'text-foreground' : 'text-muted-foreground')}>{tier.name}</span>
            </li>
          )
        })}
      </ol>
      {next && (
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-genda" style={{ width: `${pct}%` }} />
        </div>
      )}
    </section>
  )
}
