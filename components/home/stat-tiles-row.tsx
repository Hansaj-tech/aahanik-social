import { cn } from '@/lib/utils'

const TONE = {
  orange: 'bg-orange-50 text-orange-600 dark:bg-genda-soft dark:text-genda-deep',
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
} as const

function Tile({ emoji, value, suffix, label, tone }: { emoji: string; value: string; suffix?: string; label: string; tone: keyof typeof TONE }) {
  return (
    <div className={cn('flex flex-col items-center rounded-2xl px-2 py-3 text-center', TONE[tone])}>
      <span className="mb-0.5 text-lg leading-none">{emoji}</span>
      <div className="flex items-baseline gap-0.5">
        <span className="text-2xl font-bold leading-none tabular-nums">{value}</span>
        {suffix && <span className="text-xs font-semibold opacity-70">{suffix}</span>}
      </div>
      <span className="mt-1 text-xs font-medium text-muted-foreground">{label}</span>
    </div>
  )
}

/** Streak, Rajipo and today's points, at a glance, same three stats as the sibling app's own
 * dashboard stat row. */
export function StatTilesRow({ streak, rajipo, points, pointsLabel }: { streak: number; rajipo: number; points: number; pointsLabel: string }) {
  return (
    <div className="grid grid-cols-3 gap-1 rounded-2xl border border-hairline bg-background p-1 shadow-card">
      <Tile emoji="🔥" value={`${streak}`} suffix="d" label="Day streak" tone="orange" />
      <Tile emoji="✨" value={rajipo.toLocaleString('en-IN')} label="Rajipo" tone="amber" />
      <Tile emoji="⭐" value={`${points}`} suffix="pts" label={pointsLabel} tone="emerald" />
    </div>
  )
}
