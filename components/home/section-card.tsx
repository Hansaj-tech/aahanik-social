import { AartiIcon, MansiIcon, OtherIcon, PoojaIcon, VanchanIcon } from '@/components/icons'
import { GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import { cn } from '@/lib/utils'

const ICON: Record<ActivityGroup, typeof AartiIcon> = {
  aarti: AartiIcon,
  mansi: MansiIcon,
  vanchan: VanchanIcon,
  pooja: PoojaIcon,
  other: OtherIcon,
}

/**
 * One section (Aarti, Mansi, ...) as a card whose tasks are buttons inside it,
 * two per row; an odd last one spans the full width. Each section has its own hue (--tone).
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
    <section
      className="rounded-[24px] bg-white p-4 shadow-card"
      style={{ '--tone': `var(--tone-${group})`, '--tone-soft': `var(--tone-${group}-soft)` } as React.CSSProperties}
    >
      <header className="mb-3 flex items-center gap-3">
        <span className={cn('flex h-8 w-8 items-center justify-center rounded-full transition-colors duration-200', done === total ? 'bg-(--tone) text-white' : 'bg-(--tone-soft) text-(--tone)')}>
          <Icon aria-hidden className="h-5 w-5" />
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
