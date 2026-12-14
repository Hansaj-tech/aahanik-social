import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/** The last 7 days: full day (all main tasks), partial, or missed. Today is outlined. */
export function WeekStrip({ week, total }: { week: { date: string; done: number }[]; total: number }) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="This week">
      {week.map((d, i) => {
        const isToday = i === week.length - 1
        const full = total > 0 && d.done >= total
        const pct = total > 0 ? Math.min(1, d.done / total) : 0
        const day = new Date(`${d.date}T12:00:00`)
        const label = day.toLocaleDateString('en-IN', { weekday: 'short' })
        return (
          <li key={d.date} className="flex flex-col items-center gap-1" aria-label={`${label}: ${d.done} of ${total}`}>
            <span className={cn('text-[12px] font-medium', isToday ? 'text-kesar-deep' : 'text-muted-foreground')}>{label.slice(0, 2)}</span>
            <span
              className={cn(
                'relative flex h-9 w-9 items-center justify-center rounded-full',
                full ? 'bg-genda text-white' : 'bg-muted',
                isToday && 'ring-2 ring-kesar ring-offset-2 ring-offset-white',
              )}
            >
              {full ? (
                <Check className="h-5 w-5" strokeWidth={3} />
              ) : pct > 0 ? (
                // Partial day: a marigold arc for how much was done.
                <svg viewBox="0 0 36 36" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="18" cy="18" r="15" fill="none" stroke="#f5a623" strokeWidth="4" strokeLinecap="round" strokeDasharray={`${pct * 94.2} 94.2`} />
                </svg>
              ) : null}
              {!full && <span className="text-[12px] font-semibold tabular-nums text-muted-foreground">{day.getDate()}</span>}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
