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
  /** 'brand' (marigold/--genda) matches the sibling app's solid orange-500 Bonus Rajipo
   * header. 'brand-legacy' is the original burnt-orange (--brand-700) treatment, and
   * 'plain' this app's original plain-card look — both kept only for the "classic" layout
   * toggle (components/design-pref.tsx), drop once that's gone. 'plain-new' is the sibling's
   * literal "Today's Aahanik" card — exact classes, not this app's own tokens. */
  tone?: 'plain' | 'plain-new' | 'brand' | 'brand-legacy'
  children: React.ReactNode
}) {
  const tinted = tone === 'brand' || tone === 'brand-legacy'
  return (
    <section
      className={cn(
        'overflow-hidden shadow-card',
        tone === 'plain-new' ? 'rounded-3xl border border-orange-100 bg-white dark:border-hairline dark:bg-background' : 'rounded-[24px] border',
        tone === 'brand'
          ? 'border-orange-200 bg-orange-50 dark:border-genda-soft dark:bg-genda-soft/40'
          : tone === 'brand-legacy'
            ? 'border-brand-200 bg-brand-50'
            : tone === 'plain'
              ? 'border-hairline bg-background'
              : '',
      )}
    >
      <header
        className={cn(
          'flex items-center gap-3',
          tone === 'plain-new' ? 'justify-between border-b border-orange-50 px-4 py-3.5 dark:border-divider' : 'px-5 py-3.5',
          tone === 'brand'
            ? 'border-b border-orange-200 bg-orange-500 text-white dark:border-genda-soft dark:bg-genda'
            : tone === 'brand-legacy'
              ? 'bg-brand-700 text-white'
              : tone === 'plain'
                ? 'border-b border-divider'
                : '',
        )}
      >
        {Icon && <Icon aria-hidden className="h-5 w-5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h3 className={cn(tone === 'plain-new' ? 'text-sm font-bold text-orange-900 dark:text-ink' : 'text-body font-display font-bold', tone === 'plain' && 'text-ink')}>{title}</h3>
          {description && <p className={cn('text-caption', tinted ? 'text-white/80' : 'text-muted-foreground')}>{description}</p>}
        </div>
        {/* Not font-mono: Reddit Mono's slashed zero is fine for tags/handles but reads as a
            glitch on a plain count like "0/10 done", shown on every unstarted day. */}
        <span
          className={cn(
            'shrink-0 font-medium tabular-nums',
            tone === 'plain-new' ? 'text-xs text-orange-400 dark:text-genda-deep' : 'text-caption',
            tone === 'plain' && 'text-brand-700',
            tinted && 'text-white/80',
          )}
        >
          {done}/{total} done
        </span>
      </header>
      <ul
        className={cn(
          'divide-y',
          tone === 'brand'
            ? 'divide-orange-100 dark:divide-genda-soft'
            : tone === 'brand-legacy'
              ? 'divide-brand-100'
              : tone === 'plain-new'
                ? 'divide-orange-50 dark:divide-divider'
                : 'divide-divider',
        )}
      >
        {children}
      </ul>
    </section>
  )
}
