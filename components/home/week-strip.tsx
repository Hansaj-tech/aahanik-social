import { Check, FullDayIcon, Minus, StreakIcon } from '@/components/icons'
import type { DayMark } from '@/lib/tracker-summary'
import { cn } from '@/lib/utils'

export interface WeekDay {
  date: string
  /** empty: nothing recorded. none: reported "No Aahanik". some: anything ticked. full: a Super day. */
  mark: DayMark
}

const SAY = { empty: 'nothing recorded', none: 'no Aahanik, reported', some: 'recorded', full: 'Super day, 100% Aahanik' }
const day = (d: string, weekday: 'narrow' | 'long') => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday })

/** The streak and the last seven days. A recorded day gets a tick, "No Aahanik"
 * gets a dash, and a 100% day gets the gold Super day badge.
 * `inverted` is for sitting on the home card's own all-done gradient — its usual muted-gray/
 * hairline tones would wash out against a solid color background. */
export function WeekStrip({ days, streak, current, inverted = false }: { days: WeekDay[]; streak: number; current: string; inverted?: boolean }) {
  return (
    <div className={cn('mt-4 border-t pt-3', inverted ? 'border-white/25' : 'border-hairline')}>
      <div className={cn('flex items-center justify-between text-caption', inverted ? 'text-white/80' : 'text-muted-foreground')}>
        <p className="flex items-center gap-1.5">
          <StreakIcon className={cn('h-4 w-4', inverted ? 'text-white' : streak ? 'text-genda' : 'text-ink-soft/40')} />
          {streak ? (
            <span>
              <span className={cn('font-medium tabular-nums', inverted ? 'text-white' : 'text-ink')}>{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
            </span>
          ) : (
            'Record today to start a streak'
          )}
        </p>
        <p className="flex shrink-0 items-center gap-1">
          <FullDayIcon className={cn('h-4 w-4', inverted ? 'text-white' : 'text-genda')} />
          Super day
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-7">
        {days.map((d) => (
          <li key={d.date} className="flex flex-col items-center gap-1">
            <span aria-hidden className={cn('text-caption', inverted ? (d.date === current ? 'font-medium text-white' : 'text-white/70') : d.date === current ? 'font-medium text-ink' : 'text-muted-foreground')}>
              {day(d.date, 'narrow')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center">
              {d.mark === 'full' ? (
                <FullDayIcon className={cn('h-8 w-8', inverted ? 'text-white' : 'text-genda')} />
              ) : d.mark !== 'empty' ? (
                <span className={cn('flex h-6 w-6 items-center justify-center rounded-full', inverted ? 'bg-white/25 text-white' : d.mark === 'none' ? 'bg-surface text-muted-foreground' : 'bg-(--tone-other-soft) text-(--tone-other)')}>
                  {d.mark === 'none' ? <Minus className="h-3.5 w-3.5" /> : <Check weight="bold" className="h-3.5 w-3.5" />}
                </span>
              ) : (
                <span
                  className={cn(
                    'h-6 w-6 rounded-full border-2',
                    inverted ? (d.date === current ? 'border-dashed border-white/60' : 'border-white/25') : d.date === current ? 'border-dashed border-ink-soft/50' : 'border-hairline',
                  )}
                />
              )}
            </span>
            <span className="sr-only">
              {day(d.date, 'long')}: {SAY[d.mark]}
            </span>
          </li>
        ))}
      </ol>
    </div>
  )
}
