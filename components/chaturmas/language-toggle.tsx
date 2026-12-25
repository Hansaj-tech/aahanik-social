'use client'

import { cn } from '@/lib/utils'
import type { Lang } from '@/lib/chaturmas'

const LANGS: { id: Lang; label: string; name: string }[] = [
  { id: 'en', label: 'EN', name: 'English' },
  { id: 'gu', label: 'ગુ', name: 'ગુજરાતી' },
]

export function LanguageToggle({ value, onChange }: { value: Lang; onChange: (lang: Lang) => void }) {
  return (
    <div role="group" aria-label="Language" className="flex shrink-0 rounded-full bg-hairline p-1">
      {LANGS.map((l) => (
        <button
          key={l.id}
          type="button"
          lang={l.id}
          aria-label={l.name}
          aria-pressed={value === l.id}
          onClick={() => onChange(l.id)}
          className={cn(
            'h-11 min-w-11 rounded-full px-3 text-body font-medium transition-[background-color,color] duration-150',
            value === l.id ? 'bg-background text-ink shadow-sm' : 'text-ink-soft',
          )}
        >
          {l.label}
        </button>
      ))}
    </div>
  )
}
