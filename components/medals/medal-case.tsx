'use client'

import { useState } from 'react'
import { MedalDialog } from '@/components/medals/medal-dialog'
import { MedalImage } from '@/components/medals/medal-image'
import { isEarned, MEDALS, type MedalId, type MedalStats } from '@/lib/medals'

const LEVELS = [
  ['easy', 'Easy'],
  ['medium', 'Medium'],
  ['hard', 'Hard'],
] as const

/** All the medals, by how hard they are. The name and what it takes show on a tap. */
export function MedalCase({ stats }: { stats: MedalStats }) {
  const [open, setOpen] = useState<MedalId[]>([])
  return (
    <>
      {LEVELS.map(([level, label]) => (
        <div key={level} className="mb-4">
          <p className="text-caption font-medium text-muted-foreground">{label}</p>
          <ul aria-label={label} className="-mx-2 mt-1 grid grid-cols-5">
            {MEDALS.filter((m) => m.level === level).map((m) => {
              const earned = isEarned(m, stats)
              return (
                <li key={m.id}>
                  <button type="button" onClick={() => setOpen([m.id])} aria-label={`${m.name}, ${earned ? 'earned' : 'not earned yet'}`} className="block w-full rounded-2xl p-1 transition-transform duration-150 active:scale-[0.96]">
                    <MedalImage medal={m} earned={earned} className="w-full" />
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      ))}
      <MedalDialog ids={open} stats={stats} onClose={() => setOpen([])} />
    </>
  )
}
