import { Award, Lock } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import { cn } from '@/lib/utils'

/** Next badge to earn (by lifetime Rajipo), progress toward it, and the full set. */
export function BadgeStrip({ rajipo, stages }: { rajipo: number; stages: number[] }) {
  const sorted = [...stages].sort((a, b) => a - b)
  const reached = tierIndex(rajipo, sorted)
  const nextIdx = reached + 1 < sorted.length ? reached + 1 : null
  const tierAt = (i: number) => BADGE_TIERS[Math.min(i, BADGE_TIERS.length - 1)]
  const prev = reached >= 0 ? sorted[reached] : 0
  const target = nextIdx !== null ? sorted[nextIdx] : prev
  const pct = nextIdx !== null ? Math.min(100, Math.round(((rajipo - prev) / (target - prev)) * 100)) : 100
  const focus = tierAt(nextIdx ?? Math.max(reached, 0))

  return (
    <section aria-label="Badges" className="mt-6 rounded-3xl border-2 border-b-[5px] border-stone p-4">
      <div className="flex items-center gap-4">
        <span
          className={cn('flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border-b-4 text-white', nextIdx !== null && 'opacity-90')}
          style={{ backgroundColor: focus.color, borderColor: 'rgba(0,0,0,0.18)' }}
        >
          <Award className="h-8 w-8" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[14px] text-muted-foreground">{nextIdx !== null ? 'Next badge' : 'Highest badge'}</p>
          <h2 className="text-[22px] font-extrabold leading-tight">{focus.name}</h2>
          <p className="text-[14px] text-muted-foreground">
            {nextIdx !== null ? (
              <>
                <strong className="font-extrabold text-foreground">{(target - rajipo).toLocaleString('en-IN')}</strong> Rajipo to go
              </>
            ) : (
              'You’ve earned every badge'
            )}
          </p>
        </div>
      </div>
      {nextIdx !== null && (
        <div className="mt-3 h-3 overflow-hidden rounded-full bg-muted" aria-hidden>
          <div className="h-full rounded-full bg-genda" style={{ width: `${pct}%` }} />
        </div>
      )}
      <ol className="mt-4 grid grid-cols-6 gap-1">
        {sorted.map((m, i) => {
          const t = tierAt(i)
          const earned = i <= reached
          return (
            <li key={m} className="flex flex-col items-center gap-1" title={`${t.name}: ${m.toLocaleString('en-IN')} Rajipo`}>
              <span
                className={cn('flex h-9 w-9 items-center justify-center rounded-full', earned ? 'text-white' : 'bg-muted text-muted-foreground/60')}
                style={earned ? { backgroundColor: t.color } : undefined}
              >
                {earned ? <Award className="h-[18px] w-[18px]" /> : <Lock className="h-3.5 w-3.5" />}
              </span>
              <span className={cn('text-[11px] font-medium', earned ? 'text-foreground' : 'text-muted-foreground')}>{t.name}</span>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
