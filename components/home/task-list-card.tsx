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
    <section className="overflow-hidden rounded-[24px] bg-white shadow-card">
      <header className={cn('flex items-center gap-3 px-4 py-3', tone === 'brand' ? 'bg-brand-600 text-white' : 'border-b border-hairline')}>
        {Icon && <Icon aria-hidden className="h-5 w-5 shrink-0" />}
        <div className="min-w-0 flex-1">
          <h3 className={cn('text-body font-display', tone === 'plain' && 'text-ink')}>{title}</h3>
          {description && <p className={cn('text-caption', tone === 'brand' ? 'text-white/80' : 'text-muted-foreground')}>{description}</p>}
        </div>
        <span className={cn('shrink-0 text-caption font-medium tabular-nums', tone === 'plain' && 'text-muted-foreground')}>
          {done}/{total}
        </span>
      </header>
      <ul className="divide-y divide-hairline">{children}</ul>
    </section>
  )
}
