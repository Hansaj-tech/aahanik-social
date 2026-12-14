import { BookOpen, Flower2, HeartHandshake, Sparkles, Sun } from 'lucide-react'
import { GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import { cn } from '@/lib/utils'

const ICON: Record<ActivityGroup, typeof Sun> = {
  aarti: Sun,
  mansi: HeartHandshake,
  vanchan: BookOpen,
  pooja: Flower2,
  other: Sparkles,
}

/**
 * One section (Aarti, Mansi, ...) as a card whose tasks are buttons inside it,
 * two per row; an odd last one spans the full width.
 */
export function SectionCard({
  group,
  done,
  total,
  children,
}: {
  group: ActivityGroup
  done: number
  total: number
  children: React.ReactNode
}) {
  const Icon = ICON[group]
  return (
    <section className="rounded-[24px] bg-white p-3 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
      <header className="mb-2.5 flex items-center gap-2.5 px-1 pt-0.5">
        <span className={cn('flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200', done === total ? 'bg-kesar text-white' : 'bg-surface text-ink-soft')}>
          <Icon className="h-4 w-4" />
        </span>
        <h3 className="flex-1 text-body font-display">{GROUP_LABEL[group]}</h3>
        <span className="text-caption font-medium tabular-nums text-muted-foreground">
          {done}/{total}
        </span>
      </header>
      <ul className={cn('grid grid-cols-2 gap-2', total % 2 === 1 && '[&>li:last-child]:col-span-2')}>{children}</ul>
    </section>
  )
}
