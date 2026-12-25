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
  tone?: 'plain' | 'brand'
  children: React.ReactNode
}) {
  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className={cn('flex items-center gap-3 px-5 py-3.5', tone === 'brand' ? 'bg-brand-700 text-white' : 'border-b border-divider')}>
        {Icon && <Icon aria-hidden className="h-5 w-5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h3 className={cn('text-body font-display font-bold', tone === 'plain' && 'text-ink')}>{title}</h3>
          {description && <p className={cn('text-caption', tone === 'brand' ? 'text-white/80' : 'text-muted-foreground')}>{description}</p>}
        </div>
        {/* Not font-mono: Reddit Mono's slashed zero is fine for tags/handles but reads as a
            glitch on a plain count like "0/10 done", shown on every unstarted day. */}
        <span className={cn('shrink-0 text-caption font-medium tabular-nums', tone === 'plain' && 'text-brand-700')}>
          {done}/{total} done
        </span>
      </header>
      <ul className="divide-y divide-divider">{children}</ul>
    </section>
  )
}
