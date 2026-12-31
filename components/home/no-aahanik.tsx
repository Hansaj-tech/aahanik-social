import { Minus } from '@/components/icons'
import { cn } from '@/lib/utils'

/** The last thing on home: an honest "I did nothing today". It earns no Rajipo but keeps the
 * streak, because the streak is about recording every day. */
export function NoAahanik({ on, today, onToggle }: { on: boolean; today: boolean; onToggle: () => void }) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onToggle}
      className={cn(
        'flex w-full items-center gap-3 rounded-3xl border border-orange-100 px-4 py-3.5 text-left shadow-card transition-transform duration-150 active:scale-[0.98] dark:border-hairline',
        on ? 'bg-surface' : 'bg-white dark:bg-background',
      )}
    >
      <span
        aria-hidden
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border-2',
          on ? 'border-ink-soft bg-ink-soft text-white dark:text-background' : 'border-orange-200 dark:border-hairline',
        )}
      >
        {on && <Minus className="h-3.5 w-3.5" />}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block text-sm font-medium leading-snug text-orange-900 dark:text-ink">{today ? 'No Aahanik today' : 'No Aahanik that day'}</span>
        <span className="block text-caption text-muted-foreground">No Rajipo, but reporting it keeps your streak.</span>
      </span>
    </button>
  )
}
