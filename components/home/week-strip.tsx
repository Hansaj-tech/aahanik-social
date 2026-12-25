import { Check, FullDayIcon, StreakIcon } from '@/components/icons'
import { cn } from '@/lib/utils'

export interface WeekDay {
  date: string
  /** none: nothing logged. some: at least one main task. full: all of them. */
  mark: 'none' | 'some' | 'full'
}

const SAY = { none: 'nothing logged', some: 'logged', full: '100% Aahanik' }
const day = (d: string, weekday: 'narrow' | 'long') => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday })

/** The streak and the last seven days. A logged day gets a tick; a 100% day gets the gold seal. */
export function WeekStrip({ days, streak, current }: { days: WeekDay[]; streak: number; current: string }) {
  return (
    <div className="mt-4 border-t border-hairline pt-3">
      <div className="flex items-center justify-between text-caption text-muted-foreground">
        <p className="flex items-center gap-1.5">
          <StreakIcon className={cn('h-4 w-4', streak ? 'text-genda' : 'text-ink-soft/40')} />
          {streak ? (
            <span>
              <span className="font-medium tabular-nums text-ink">{streak}</span> {streak === 1 ? 'day' : 'days'} in a row
            </span>
          ) : (
            'Tick one to start a streak'
          )}
        </p>
        <p className="flex shrink-0 items-center gap-1">
          <FullDayIcon className="h-4 w-4 text-genda" />
          100% day
        </p>
      </div>
      <ol className="mt-3 grid grid-cols-7">
        {days.map((d) => (
          <li key={d.date} className="flex flex-col items-center gap-1">
            <span aria-hidden className={cn('text-caption', d.date === current ? 'font-medium text-ink' : 'text-muted-foreground')}>
              {day(d.date, 'narrow')}
            </span>
            <span className="flex h-8 w-8 items-center justify-center">
              {d.mark === 'full' ? (
                <FullDayIcon className="h-8 w-8 text-genda" />
              ) : d.mark === 'some' ? (
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-(--tone-other-soft) text-(--tone-other)">
                  <Check weight="bold" className="h-3.5 w-3.5" />
                </span>
              ) : (
                <span className={cn('h-6 w-6 rounded-full border-2', d.date === current ? 'border-dashed border-ink-soft/50' : 'border-hairline')} />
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
