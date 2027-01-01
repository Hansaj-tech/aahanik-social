'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from '@/components/icons'
import { MedalDialog } from '@/components/medals/medal-dialog'
import { MedalImage } from '@/components/medals/medal-image'
import { isEarned, MEDALS, progress, type MedalId, type MedalStats } from '@/lib/medals'
import { cn } from '@/lib/utils'

/** Medals on home: the earned ones first, then the rest with the closest to being earned in front. */
export function MedalRow({ stats, username }: { stats: MedalStats; username: string }) {
  const [open, setOpen] = useState<MedalId[]>([])
  const part = (m: (typeof MEDALS)[number]) => progress(m, stats) / m.goal
  const medals = [...MEDALS].sort((a, b) => part(b) - part(a))
  return (
    <div className="rounded-2xl border border-hairline bg-background p-4 shadow-card">
      <div className="mb-3 flex items-center justify-between">
        <span className="text-caption font-semibold text-muted-foreground">Your Medals</span>
        <Link href={`/u/${username}`} className="relative flex items-center gap-0.5 text-caption text-muted-foreground transition-[color,opacity] after:absolute after:-inset-x-2 after:-top-4.5 after:-bottom-2.5 hover:text-ink active:opacity-60">
          View all <ChevronRight className="h-3 w-3" />
        </Link>
      </div>
      <ul className="scrollbar-hide relative -mx-4 flex overflow-x-auto px-2">
        {medals.map((m) => {
          const earned = isEarned(m, stats)
          return (
            <li key={m.id} className="shrink-0">
              <button type="button" onClick={() => setOpen([m.id])} className="flex w-20 flex-col items-center gap-1 rounded-2xl transition-transform duration-150 active:scale-[0.96]">
                <MedalImage medal={m} earned={earned} className="w-16" />
                <span className={cn('text-center text-caption-2 font-semibold', earned ? 'text-ink' : 'text-muted-foreground')}>
                  {m.name}
                  <span className="sr-only">, {earned ? 'earned' : 'not earned yet'}</span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
      <MedalDialog ids={open} stats={stats} onClose={() => setOpen([])} />
    </div>
  )
}
