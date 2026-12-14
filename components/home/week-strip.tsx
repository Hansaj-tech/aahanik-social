import { Check } from 'lucide-react'
import { cn } from '@/lib/utils'

/** Last 7 days on the ink card: kesar when every main task was done, an arc for partial days. */
export function WeekStrip({ week, total }: { week: { date: string; done: number }[]; total: number }) {
  return (
    <ol className="grid grid-cols-7 gap-1" aria-label="Last 7 days">
      {week.map((d, i) => {
        const isToday = i === week.length - 1
        const full = total > 0 && d.done >= total
        const pct = total > 0 ? Math.min(1, d.done / total) : 0
        const day = new Date(`${d.date}T12:00:00`)
        const label = day.toLocaleDateString('en-IN', { weekday: 'short' })
        return (
          <li key={d.date} className="flex flex-col items-center gap-1.5" aria-label={`${label}: ${d.done} of ${total}`}>
            <span className={cn('text-[12px]', isToday ? 'font-semibold text-white' : 'text-white/55')}>{label.slice(0, 1)}</span>
            <span
              className={cn(
                'relative flex h-7 w-7 items-center justify-center rounded-full',
                full ? 'bg-kesar text-white' : 'bg-white/10',
                isToday && !full && 'ring-1 ring-white/60',
              )}
            >
              {full ? (
                <Check className="h-3.5 w-3.5" strokeWidth={3} />
              ) : pct > 0 ? (
                <svg viewBox="0 0 28 28" className="absolute inset-0 -rotate-90" aria-hidden>
                  <circle cx="14" cy="14" r="12" fill="none" stroke="var(--kesar)" strokeWidth="2.5" strokeLinecap="round" strokeDasharray={`${pct * 75.4} 75.4`} />
                </svg>
              ) : null}
            </span>
          </li>
        )
      })}
    </ol>
  )
}
