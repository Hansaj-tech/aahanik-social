import { cn } from '@/lib/utils'

const TONE = {
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  orange: 'bg-orange-50 text-orange-600 dark:bg-genda-soft dark:text-genda-deep',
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

/** Rajipo, streak and today's points as three stat tiles, then the day's Aahanik as a flat
 * fraction + bar that turns into a solid marigold-to-amber gradient once the day is full. */
export function RajipoStats({
  rajipo,
  streak,
  todayPoints,
  isToday,
  dayLabel,
  done,
  total,
  none,
}: {
  rajipo: number
  streak: number
  todayPoints: number
  isToday: boolean
  dayLabel: string
  done: number
  total: number
  /** Reported as "No Aahanik". */
  none: boolean
}) {
  const allDone = total > 0 && done === total
  const pct = total > 0 ? Math.round((done / total) * 100) : 0
  return (
    <>
      <div className="grid grid-cols-3 gap-1 rounded-2xl border border-hairline bg-background p-1 shadow-card">
        <Tile emoji="✨" value={rajipo.toLocaleString('en-IN')} label="Rajipo" tone="amber" />
        <Tile emoji="🔥" value={`${streak}`} suffix="d" label="Day streak" tone="orange" />
        <Tile emoji="⭐" value={`${todayPoints}`} suffix="pts" label={isToday ? 'Today' : 'That day'} tone="emerald" />
      </div>
      <div
        className={cn(
          'rounded-3xl border p-5 transition-colors duration-300',
          allDone ? 'border-transparent bg-gradient-to-r from-genda to-amber-500 text-white shadow-card' : 'border-hairline bg-background shadow-card',
        )}
      >
        <div className="flex items-center justify-between gap-3">
          <span className={cn('text-sm font-semibold', allDone ? 'text-white' : 'text-ink')}>{allDone ? '🎉 All Complete!' : dayLabel}</span>
          <span className={cn('text-sm font-bold tabular-nums', allDone ? 'text-white/90' : 'text-muted-foreground')}>{none ? 'None, recorded' : `${done} / ${total}`}</span>
        </div>
        <div className={cn('mt-3 h-2.5 overflow-hidden rounded-full', allDone ? 'bg-white/20' : 'bg-surface-elevated')}>
          <div className={cn('h-full rounded-full transition-all duration-700', allDone ? 'bg-white' : 'bg-gradient-to-r from-genda to-amber-400')} style={{ width: `${pct}%` }} />
        </div>
        {allDone && <p className="mt-2.5 text-center text-xs font-medium text-white/80">Jai Swaminarayan! Rajipo earned today 🙏</p>}
      </div>
    </>
  )
}
