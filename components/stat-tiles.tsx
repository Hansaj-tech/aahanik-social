import type { ComponentType } from 'react'
import type { IconProps } from '@/components/icons'
import { cn } from '@/lib/utils'

export interface StatTile {
  icon: ComponentType<IconProps>
  value: string
  label: string
  tone: 'brand' | 'genda' | 'teal'
}

const TONE: Record<StatTile['tone'], string> = {
  brand: 'bg-brand-50 text-brand-700',
  genda: 'bg-genda-soft text-genda-deep',
  teal: 'bg-(--tone-other-soft) text-(--tone-other)',
}

/** A row of colored stat tiles — Rajipo, streak, and the like, at a glance. */
export function StatTiles({ items }: { items: StatTile[] }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {items.map((it) => (
        <div key={it.label} className={cn('flex flex-col items-center gap-1 rounded-2xl py-3 text-center', TONE[it.tone])}>
          <it.icon className="h-5 w-5" />
          {/* The display font, not font-mono: Reddit Mono's "0" is slashed to tell it apart
              from "O" in code, which reads as a glitch on a big, bare numeral like this. */}
          <span className="font-display text-heading font-bold tabular-nums">{it.value}</span>
          <span className="text-caption text-muted-foreground">{it.label}</span>
        </div>
      ))}
    </div>
  )
}
