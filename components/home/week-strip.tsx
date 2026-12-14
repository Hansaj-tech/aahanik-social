import { cn } from '@/lib/utils'

/** Last 7 days as day pills: a filled kesar dot when every main task was done, a hollow dot for partial days, white for today. */
export function WeekStrip({ week, total }: { week: { date: string; done: number }[]; total: number }) {
  return (
    <ol className="grid grid-cols-7 gap-1.5" aria-label="Last 7 days">
      {week.map((d, i) => {
        const isToday = i === week.length - 1
        const full = total > 0 && d.done >= total
        const partial = !full && d.done > 0
        const day = new Date(`${d.date}T12:00:00`)
        const label = day.toLocaleDateString('en-IN', { weekday: 'short' })
        return (
          <li
            key={d.date}
            aria-label={`${label}: ${d.done} of ${total}`}
            className={cn(
              'flex h-[58px] flex-col items-center justify-center gap-0.5 rounded-full transition-colors duration-200',
              isToday ? 'bg-white text-ink' : full ? 'bg-kesar/20 text-white' : 'bg-white/[0.06] text-white/70',
            )}
          >
            <span className={cn('text-[11px]', isToday ? 'text-ink/60' : full ? 'text-white/70' : 'text-white/45')}>{label.slice(0, 2)}</span>
            <span className="text-[15px] font-semibold tabular-nums">{day.getDate()}</span>
            <span className={cn('h-1.5 w-1.5 rounded-full', full ? 'bg-kesar' : partial ? 'border border-kesar' : 'bg-transparent')} />
          </li>
        )
      })}
    </ol>
  )
}
