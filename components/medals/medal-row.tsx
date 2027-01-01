'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from '@/components/icons'
import { MedalDialog } from '@/components/medals/medal-dialog'
import { MedalImage } from '@/components/medals/medal-image'
import { isEarned, medalsToShow, type MedalId, type MedalStats } from '@/lib/medals'
import { cn } from '@/lib/utils'

/** One sideways row of medals, on home and on your profile: the hardest you have earned first. */
export function MedalRow({ stats, flat = false }: { stats: MedalStats; /** Only the medals, without the card and its heading: on your profile. */ flat?: boolean }) {
  const [open, setOpen] = useState<MedalId[]>([])
  return (
    <div className={cn(flat ? 'px-4' : 'rounded-2xl border border-hairline bg-background p-4 shadow-card')}>
      {!flat && (
        <div className="mb-3 flex items-center justify-between">
          <span className="text-caption font-semibold text-muted-foreground">Your Medals</span>
          <Link href="/medals" className="relative flex items-center gap-0.5 text-caption text-muted-foreground transition-[color,opacity] after:absolute after:-inset-x-2 after:-top-4.5 after:-bottom-2.5 hover:text-ink active:opacity-60">
            View all <ChevronRight className="-mr-1 h-3 w-3" />
          </Link>
        </div>
      )}
      <ul aria-label="Your Medals" className={cn('scrollbar-hide relative -mx-4 flex overflow-x-auto px-2', flat && 'gap-2')}>
        {medalsToShow(stats).map((m) => {
          const earned = isEarned(m, stats)
          return (
            <li key={m.id} className="shrink-0">
              <button type="button" onClick={() => setOpen([m.id])} className="flex min-w-20 flex-col items-center gap-1 rounded-2xl transition-transform duration-150 active:scale-[0.96]">
                <MedalImage medal={m} earned={earned} className="w-16" />
                <span className={cn('whitespace-nowrap px-1 text-center text-caption-2 font-semibold', earned ? 'text-ink' : 'text-muted-foreground')}>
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
