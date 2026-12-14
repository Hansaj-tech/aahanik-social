import Link from 'next/link'
import { ArrowUpRight, Gem } from 'lucide-react'
import { BADGE_TIERS } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'

/** The home screen's main card: lifetime Rajipo, today's progress against what's possible, and the next badge. */
export function RajipoCard({
  rajipo,
  today,
  mainToday,
  mainPossible,
  bonusToday,
  stages,
}: {
  rajipo: number
  today: number
  mainToday: number
  mainPossible: number
  bonusToday: number
  stages: number[]
}) {
  const sorted = [...stages].sort((a, b) => a - b)
  const reached = tierIndex(rajipo, sorted)
  const next = reached + 1 < sorted.length ? { name: BADGE_TIERS[Math.min(reached + 1, BADGE_TIERS.length - 1)].name, left: sorted[reached + 1] - rajipo } : null
  const pct = mainPossible ? Math.min(1, mainToday / mainPossible) : 0

  return (
    <section aria-label="Your Rajipo" className="rounded-[26px] bg-white p-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
      <div className="flex items-start justify-between">
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-kesar/10 text-kesar">
          <Gem className="h-[18px] w-[18px]" />
        </span>
        <Link href="/me" aria-label="Rajipo details" className="flex h-9 w-9 items-center justify-center rounded-full text-muted-foreground ring-1 ring-hairline transition-colors hover:text-ink">
          <ArrowUpRight className="h-4 w-4" />
        </Link>
      </div>
      <p className="mt-2 flex items-baseline gap-2">
        <span className="font-sans text-[40px] font-medium leading-none tracking-[-0.02em] tabular-nums">{rajipo.toLocaleString('en-IN')}</span>
        <span className="text-[15px] text-muted-foreground">Rajipo</span>
      </p>
      <div className="mt-3 flex items-baseline justify-between text-[14px]">
        <span>
          <span className="font-semibold">+{today}</span> <span className="text-muted-foreground">today</span>
        </span>
        <span className="text-muted-foreground tabular-nums">
          {mainToday}/{mainPossible} Aahanik
        </span>
      </div>
      <div className="mt-2 h-2.5 overflow-hidden rounded-full bg-surface" aria-hidden>
        <div
          className="h-full origin-left rounded-full bg-gradient-to-r from-[#ffb489] to-kesar transition-transform duration-500 ease-[var(--ease-out)]"
          style={{ transform: `scaleX(${pct})` }}
        />
      </div>
      <dl className="mt-3 grid grid-cols-3 gap-2">
        <div className="rounded-2xl bg-surface px-3 py-2.5">
          <dt className="text-[12px] text-muted-foreground">Aahanik</dt>
          <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">+{mainToday}</dd>
        </div>
        <div className="rounded-2xl bg-surface px-3 py-2.5">
          <dt className="text-[12px] text-muted-foreground">Bonus</dt>
          <dd className="mt-0.5 text-[15px] font-semibold tabular-nums">+{bonusToday}</dd>
        </div>
        <div className="rounded-2xl bg-surface px-3 py-2.5">
          <dt className="truncate text-[12px] text-muted-foreground">{next ? `To ${next.name}` : 'Badges'}</dt>
          <dd className="mt-0.5 truncate text-[15px] font-semibold tabular-nums">{next ? next.left.toLocaleString('en-IN') : 'All earned'}</dd>
        </div>
      </dl>
    </section>
  )
}
