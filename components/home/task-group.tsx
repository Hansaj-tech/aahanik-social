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
    <section className="overflow-hidden rounded-2xl bg-white shadow-[0_1px_2px_rgba(31,25,21,0.06),0_8px_24px_-16px_rgba(31,25,21,0.18)] ring-1 ring-hairline">
      <header className="flex items-center gap-3 px-4 pb-2 pt-3.5">
        <span className={cn('flex h-9 w-9 shrink-0 items-center justify-center rounded-xl transition-colors duration-200', complete ? 'bg-kesar text-white' : 'bg-surface text-ink-soft')}>
          <Icon className="h-[18px] w-[18px]" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[16px] font-extrabold leading-tight">{GROUP_LABEL[group]}</h3>
          <div className="mt-1.5 h-1 overflow-hidden rounded-full bg-surface" aria-hidden>
            <div
              className="h-full origin-left rounded-full bg-gradient-to-r from-[#ff9a5c] to-kesar transition-transform duration-300 ease-[var(--ease-out)]"
              style={{ transform: `scaleX(${total ? done / total : 0})` }}
            />
          </div>
        </div>
        <span className="shrink-0 text-[13px] font-semibold tabular-nums text-muted-foreground">
          {done}/{total}
        </span>
      </header>
      <ul className="divide-y divide-hairline border-t border-hairline">{children}</ul>
    </section>
  )
}
