import type { ComponentType } from 'react'

/** A small metric tile for the top of a dashboard-style page: icon, big number, label. */
export function StatTile({
  icon: Icon,
  value,
  label,
  tone = 'var(--tone-other)',
  toneSoft = 'var(--tone-other-soft)',
}: {
  icon: ComponentType<{ className?: string }>
  value: number | string
  label: string
  tone?: string
  toneSoft?: string
}) {
  return (
    <div className="flex min-w-0 flex-1 items-center gap-3 rounded-[20px] bg-background p-4 shadow-card">
      <span
        aria-hidden
        className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
        style={{ background: toneSoft, color: tone }}
      >
        <Icon className="h-5 w-5" />
      </span>
      <span className="min-w-0">
        <span className="block font-display text-heading leading-none text-ink tabular-nums">{value}</span>
        {/* break-words matters here, not just block+no-truncate: a single unbroken word like
            "Pending" has no space to wrap at, so without it the browser can't shrink the line
            at all — it grows the whole grid track to fit the word's full width instead,
            overflowing the row, which the page's own overflow-x then clips mid-word. */}
        <span className="mt-1 block break-words text-caption leading-tight text-muted-foreground">{label}</span>
      </span>
    </div>
  )
}
