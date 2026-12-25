'use client'

import { useThemePref, type ThemePref } from '@/components/theme-toggle'
import { cn } from '@/lib/utils'

const OPTIONS: { id: ThemePref; label: string }[] = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'Match device' },
]

/** Light Luxe / Dark Obsidian Luxe — a real setting, not a floating switch. */
export function ThemeSection() {
  const [pref, choose] = useThemePref()
  return (
    <section className="rounded-[20px] bg-background p-6 shadow-card">
      <h2 className="font-display text-heading">Appearance</h2>
      <p className="mt-1 text-body text-muted-foreground">Choose how Aahanik looks on this device.</p>
      <div className="mt-4 grid grid-cols-3 gap-2 rounded-full bg-surface p-1">
        {OPTIONS.map((o) => (
          <button
            key={o.id}
            type="button"
            onClick={() => choose(o.id)}
            aria-pressed={pref === o.id}
            className={cn(
              'h-10 rounded-full text-body font-medium transition-colors duration-150',
              pref === o.id ? 'bg-brand-700 text-white' : 'text-muted-foreground hover:text-ink',
            )}
          >
            {o.label}
          </button>
        ))}
      </div>
    </section>
  )
}
