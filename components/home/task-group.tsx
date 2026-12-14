import { BookOpen, Flower2, HeartHandshake, Sparkles, Sun } from 'lucide-react'
import type { ActivityGroup } from '@/lib/constants'
import { GROUP_LABEL } from '@/lib/constants'
import { cn } from '@/lib/utils'

const ICON: Record<ActivityGroup, typeof Sun> = {
  aarti: Sun,
  mansi: HeartHandshake,
  vanchan: BookOpen,
  pooja: Flower2,
  other: Sparkles,
}

/** A card for one group of tasks: icon, name, count and a thin progress bar. */
export function TaskGroup({ group, done, total, children }: { group: ActivityGroup; done: number; total: number; children: React.ReactNode }) {
  const Icon = ICON[group]
  const complete = done === total
  return (
    <section className="overflow-hidden rounded-[24px] bg-white shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
      <header className="flex items-center gap-2.5 px-4 pb-1 pt-3.5">
        <span className={cn('flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200', complete ? 'bg-kesar text-white' : 'bg-surface text-ink-soft')}>
          <Icon className="h-[15px] w-[15px]" />
        </span>
        <h3 className="flex-1 text-[15px] font-bold leading-tight">{GROUP_LABEL[group]}</h3>
        <span className="text-[13px] tabular-nums text-muted-foreground">
          {done}/{total}
        </span>
      </header>
      <ul className="divide-y divide-hairline">{children}</ul>
    </section>
  )
}
