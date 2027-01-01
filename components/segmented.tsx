import Link from 'next/link'
import { cn } from '@/lib/utils'

/** Two or three sibling views as links: grey track, white thumb. */
export function SegmentedLinks({
  label,
  items,
  className,
}: {
  label: string
  items: { href: string; label: string; active: boolean }[]
  className?: string
}) {
  return (
    <nav aria-label={label} className={cn('flex rounded-full bg-hairline p-1', className)}>
      {items.map((t) => (
        <Link
          key={t.href}
          href={t.href}
          scroll={false}
          aria-current={t.active ? 'page' : undefined}
          className={cn(
            'flex h-11 min-w-0 flex-1 items-center justify-center rounded-full px-3 text-body font-medium transition-[background-color,color] duration-150',
            t.active ? 'bg-background text-ink shadow-sm dark:bg-[#636366]' : 'text-ink-soft',
          )}
        >
          <span className="truncate">{t.label}</span>
        </Link>
      ))}
    </nav>
  )
}

/** The same control for views that switch in place. */
export function SegmentedButtons<T extends string>({ label, items, value, onChange }: { label: string; items: { id: T; label: string }[]; value: T | null; onChange: (id: T) => void }) {
  return (
    <div role="group" aria-label={label} className="flex rounded-full bg-hairline p-1">
      {items.map((t) => (
        <button
          key={t.id}
          type="button"
          aria-pressed={t.id === value}
          onClick={() => onChange(t.id)}
          className={cn(
            'flex h-11 min-w-0 flex-1 items-center justify-center rounded-full px-2 text-body font-medium transition-[background-color,color] duration-150',
            t.id === value ? 'bg-background text-ink shadow-sm dark:bg-[#636366]' : 'text-ink-soft',
          )}
        >
          <span className="truncate">{t.label}</span>
        </button>
      ))}
    </div>
  )
}

/** A filter or choice chip: tinted when on. */
export const chip = (on: boolean) =>
  cn(
    'inline-flex h-11 shrink-0 items-center rounded-full px-4 text-body font-medium ring-1 ring-inset transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]',
    on ? 'bg-brand-50 text-tint ring-brand-200' : 'bg-background text-muted-foreground ring-hairline',
  )
