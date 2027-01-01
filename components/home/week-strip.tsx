import { SuperBadge } from '@/components/home/super-badge'
import { Check, Minus } from '@/components/icons'
import type { DayMark } from '@/lib/tracker-summary'
import { cn } from '@/lib/utils'

export interface WeekDay {
  date: string
  /** empty: nothing recorded. none: reported "No Aahanik". some: anything ticked. full: a Super day. */
  mark: DayMark
}

const SAY = { empty: 'nothing recorded', none: 'no Aahanik, reported', some: 'recorded', full: 'Super day, 100% Aahanik' }
const weekday = (d: string, weekday: 'short' | 'long') => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday })

/** The last seven days, each with its day below. A recorded day gets a quiet grey tick, "No Aahanik"
 * gets a dash, and a 100% day gets the orange Super day badge. */
export function WeekStrip({ days, current }: { days: WeekDay[]; current: string }) {
  return (
    <ol className="grid grid-cols-7">
      {days.map((d) => (
        <li key={d.date} className="flex flex-col items-center gap-1">
          <span className="flex h-8 w-8 items-center justify-center">
            {d.mark === 'full' ? (
              <SuperBadge className="h-8 w-8" />
            ) : d.mark !== 'empty' ? (
              <span className="flex h-6 w-6 items-center justify-center rounded-full bg-surface-elevated text-muted-foreground">
                {d.mark === 'none' ? <Minus className="h-3.5 w-3.5" /> : <Check weight="bold" className="h-3.5 w-3.5" />}
              </span>
            ) : (
              <span
                className={cn(
                  'h-6 w-6 rounded-full border-2',
                  d.date === current ? 'border-dashed border-ink-soft/50' : 'border-hairline',
                )}
              />
            )}
          </span>
          <span aria-hidden className={cn('text-caption', d.date === current ? 'font-medium text-ink' : 'text-muted-foreground')}>
            {weekday(d.date, 'short')}
          </span>
          <span className="sr-only">
            {weekday(d.date, 'long')}: {SAY[d.mark]}
          </span>
        </li>
      ))}
    </ol>
  )
}
