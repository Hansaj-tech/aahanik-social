import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import { cn } from '@/lib/utils'

/** Ported from the sibling app's components/dashboard/badge-strip.tsx (the row; its
 * celebration modal is skipped here — this app already has its own, components/home/
 * badge-celebration.tsx, fired from today-view.tsx's toggle handler). Same markup/classes,
 * our own tier data and routes. */
export function BadgeRow({ rajipo, stages, username }: { rajipo: number; stages: number[]; username: string }) {
  const milestones = (stages.length > 0 ? [...stages] : []).sort((a, b) => a - b)
  if (!milestones.length) return null
  const reached = tierIndex(rajipo, milestones)

  return (
    <div className="rounded-2xl border border-genda-soft bg-background px-4 py-3">
      <div className="mb-2.5 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wide text-genda">Your Badges</span>
        <Link href={`/u/${username}`} className="flex items-center gap-0.5 text-[11px] text-muted-foreground transition-colors hover:text-genda-deep">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>

      <div className="flex items-center gap-3">
        {milestones.map((m, i) => {
          const earned = i <= reached
          const isNext = i === reached + 1
          const tier = BADGE_TIERS[Math.min(i, BADGE_TIERS.length - 1)]
          return (
            <div key={m} className="flex min-w-0 flex-1 flex-col items-center gap-1">
              <div
                className={cn(
                  'relative flex h-11 w-11 items-center justify-center rounded-full text-xl shadow-sm',
                  !earned && 'bg-genda-soft opacity-40',
                  isNext && !earned && 'border-2 border-dashed border-genda/50',
                )}
                style={earned ? { backgroundColor: tier.color } : undefined}
              >
                <span className="drop-shadow-sm">{earned ? tier.emoji : '🔒'}</span>
                {earned && <div className="absolute inset-0 rounded-full bg-gradient-to-br from-white/25 to-transparent" />}
              </div>
              <span className={cn('w-full truncate text-center text-[9px] font-bold uppercase tracking-wide', earned ? 'text-ink' : 'text-muted-foreground')}>
                {tier.name}
              </span>
            </div>
          )
        })}
      </div>
    </div>
  )
}
