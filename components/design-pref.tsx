'use client'

import { useEffect, useState } from 'react'
import { cn } from '@/lib/utils'

const KEY = 'aahanik-design-pref'
export type DesignPref = 'classic' | 'new'

/** Temporary: lets the Home page render either the live ("classic") layout or the
 * sibling-app-matched redesign ("new"), so the two can be compared side by side on one
 * device instead of only from memory. Remove this, components/design-toggle.tsx, and the
 * branches in today-view.tsx/app-shell.tsx once a direction is picked. */
export function useDesignPref() {
  const [pref, setPref] = useState<DesignPref>('new')

  useEffect(() => {
    const stored = localStorage.getItem(KEY) as DesignPref | null
    if (stored === 'classic' || stored === 'new') setPref(stored)
  }, [])

  function choose(next: DesignPref) {
    setPref(next)
    localStorage.setItem(KEY, next)
  }

  return [pref, choose] as const
}

/** The floating switch itself — always on screen (bottom-left, clear of the tab bar) so
 * either layout can be flipped to the other with one tap. */
export function DesignToggle() {
  const [pref, choose] = useDesignPref()
  return (
    <div
      className="fixed bottom-24 left-4 z-40 flex items-center gap-0.5 rounded-full bg-background p-1 text-caption font-medium shadow-[0_8px_24px_rgba(0,0,0,0.2)]"
      style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
    >
      <button
        type="button"
        onClick={() => choose('classic')}
        className={cn('rounded-full px-3 py-1.5 transition-colors', pref === 'classic' ? 'bg-ink text-background' : 'text-muted-foreground')}
      >
        Classic
      </button>
      <button
        type="button"
        onClick={() => choose('new')}
        className={cn('rounded-full px-3 py-1.5 transition-colors', pref === 'new' ? 'bg-ink text-background' : 'text-muted-foreground')}
      >
        New
      </button>
    </div>
  )
}
