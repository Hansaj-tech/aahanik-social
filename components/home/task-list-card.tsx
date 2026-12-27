import type { ComponentType } from 'react'
import { cn } from '@/lib/utils'

/** A flat, single card of divided task rows — "Today's Aahanik" or "Bonus Rajipo". */
export function TaskListCard({
  title,
  description,
  icon: Icon,
  done,
  total,
  tone = 'plain',
  children,
}: {
  title: string
  description?: string
  icon?: ComponentType<{ className?: string; 'aria-hidden'?: boolean }>
  done: number
  total: number
  /** 'plain' is the sibling app's "Today's Aahanik" card (white, border-orange-100).
   * 'brand' is its solid orange-500 "Bonus Rajipo" header. */
  tone?: 'plain' | 'brand'
  children: React.ReactNode
}) {
  return (
    <section
      className={cn(
        'overflow-hidden rounded-3xl border shadow-card',
        tone === 'brand' ? 'border-orange-200 bg-orange-50 dark:border-genda-soft dark:bg-genda-soft/40' : 'border-orange-100 bg-white dark:border-hairline dark:bg-background',
      )}
    >
      <header
        className={cn(
          'flex items-center justify-between gap-3 px-4 py-3.5',
          tone === 'brand' ? 'border-b border-orange-200 bg-orange-500 text-white dark:border-genda-soft dark:bg-genda' : 'border-b border-orange-50 dark:border-divider',
        )}
      >
        {Icon && <Icon aria-hidden className="h-5 w-5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h3 className={cn('text-sm font-bold', tone === 'brand' ? '' : 'text-orange-900 dark:text-ink')}>{title}</h3>
          {description && <p className={cn('text-caption', tone === 'brand' ? 'text-white/80' : 'text-muted-foreground')}>{description}</p>}
        </div>
        {/* Not font-mono: Reddit Mono's slashed zero is fine for tags/handles but reads as a
            glitch on a plain count like "0/10 done", shown on every unstarted day. */}
        <span className={cn('shrink-0 text-xs font-medium tabular-nums', tone === 'brand' ? 'text-white/80' : 'text-orange-400 dark:text-genda-deep')}>
          {done}/{total} done
        </span>
      </header>
      <ul className={cn('divide-y', tone === 'brand' ? 'divide-orange-100 dark:divide-genda-soft' : 'divide-orange-50 dark:divide-divider')}>{children}</ul>
    </section>
  )
}
