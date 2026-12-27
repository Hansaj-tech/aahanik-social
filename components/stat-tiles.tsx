import type { ComponentType } from 'react'
import type { IconProps } from '@/components/icons'
import { cn } from '@/lib/utils'

export interface StatTile {
  icon: ComponentType<IconProps>
  value: string
  label: string
  tone: 'brand' | 'genda' | 'teal' | 'amber' | 'emerald' | 'orange'
  /** The sibling app's StatItem shows a raw emoji, not an icon glyph — used only when
   * variant="new" (components/design-pref.tsx), so classic keeps the icon untouched. */
  emoji?: string
  suffix?: string
}

const TONE: Record<StatTile['tone'], string> = {
  brand: 'bg-brand-50 text-brand-700',
  genda: 'bg-genda-soft text-genda-deep',
  teal: 'bg-(--tone-other-soft) text-(--tone-other)',
  // True amber, not the burnt-orange brand-700 — matches the sibling app's Rajipo tile
  // (bg-amber-50 text-amber-600), used by the "new" layout toggle (design-pref.tsx).
  amber: 'bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400',
  // Matches the sibling app's "Today" tile (bg-emerald-50 text-emerald-600) literally —
  // distinct from 'teal' (--tone-other), which stays for the profile page's 100%-days tile.
  emerald: 'bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400',
  // Matches the sibling's "Day Streak" tile (bg-orange-50 text-orange-600) literally — a
  // true orange, not 'genda's browner --genda-deep.
  orange: 'bg-orange-50 text-orange-600 dark:bg-genda-soft dark:text-genda-deep',
}

/** A row of colored stat tiles — Rajipo, streak, and the like, at a glance. */
export function StatTiles({ items, variant = 'classic' }: { items: StatTile[]; variant?: 'classic' | 'new' }) {
  const isNew = variant === 'new'
  return (
    <div className={cn('grid grid-cols-3', isNew ? 'gap-1' : 'gap-3')}>
      {items.map((it) =>
        isNew ? (
          <div key={it.label} className={cn('flex flex-col items-center rounded-2xl px-2 py-3 text-center', TONE[it.tone])}>
            <span className="mb-0.5 text-lg leading-none">{it.emoji}</span>
            <div className="flex items-baseline gap-0.5">
              <span className="text-2xl font-bold leading-none tabular-nums">{it.value}</span>
              {it.suffix && <span className="text-xs font-semibold opacity-70">{it.suffix}</span>}
            </div>
            <span className="mt-1 text-xs font-medium text-gray-500 dark:text-muted-foreground">{it.label}</span>
          </div>
        ) : (
          <div key={it.label} className={cn('flex flex-col items-center gap-1 rounded-2xl py-3 text-center', TONE[it.tone])}>
            <it.icon className="h-5 w-5" />
            {/* The display font, not font-mono: Reddit Mono's "0" is slashed to tell it apart
                from "O" in code, which reads as a glitch on a big, bare numeral like this. */}
            <span className="font-display text-heading font-bold tabular-nums">{it.value}</span>
            <span className="text-caption text-muted-foreground">{it.label}</span>
          </div>
        ),
      )}
    </div>
  )
}
