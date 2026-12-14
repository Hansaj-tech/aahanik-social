'use client'

import { useState } from 'react'
import { BookOpen, Check, ExternalLink, Flame, PlayCircle } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

export interface TileData {
  id: string
  name: string
  points: number
  oneTime: boolean
  endDate: string | null
  link: string | null
  /** This week's reading for Vanchan tasks. */
  reading?: string
}

const isVideo = (url: string) => /youtube\.com|youtu\.be/.test(url)

/**
 * A chunky, pressable task tile. The whole tile ticks the task; the small
 * link button (video, reading) sits above it and does not tick.
 */
export function TaskTile({
  task,
  done,
  streak,
  onToggle,
}: {
  task: TileData
  done: boolean
  streak: number
  onToggle: () => void
}) {
  const [sheet, setSheet] = useState(false)
  const tap = onToggle

  return (
    <li id={`t-${task.id}`} className="relative scroll-mt-24">
      <button
        type="button"
        onClick={tap}
        aria-pressed={done}
        style={{ ['--lip' as string]: done ? '#d98a0a' : 'var(--stone)' }}
        className={cn(
          'press mb-1 flex h-full min-h-[104px] w-full flex-col items-start rounded-2xl border-2 p-3 text-left',
          done ? 'border-[#d98a0a] bg-genda text-foreground' : 'border-stone bg-white hover:border-[#e8d6c9]',
        )}
      >
        <span className="flex w-full items-center justify-between">
          <span
            className={cn(
              'flex h-7 w-7 items-center justify-center rounded-full border-2 transition-colors duration-150',
              done ? 'border-white bg-white text-[#c97806]' : 'border-[#d8c8bf]',
            )}
          >
            <Check
              aria-hidden
              strokeWidth={3.5}
              className={cn('h-4 w-4 transition-[opacity,transform] duration-150 ease-[var(--ease-out)]', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')}
            />
          </span>
          <span className={cn('text-[14px] font-semibold tabular-nums', done ? 'text-foreground/80' : 'text-muted-foreground')}>+{task.points}</span>
        </span>
        <span className="mt-2 text-[16px] font-semibold leading-snug text-foreground">{task.name}</span>
        <span className={cn('mt-auto flex items-center gap-2 pt-1 text-[12px]', done ? 'text-foreground/80' : 'text-muted-foreground')}>
          {streak > 1 && (
            <span className="inline-flex items-center gap-0.5">
              <Flame className={cn('h-3 w-3', done ? 'fill-kesar text-kesar' : 'fill-genda text-genda')} />
              {streak}
            </span>
          )}
          {task.oneTime && <span>One-time{task.endDate ? `, until ${shortDay(task.endDate)}` : ''}</span>}
        </span>
      </button>

      {(task.reading || task.link) && (
        <span className="absolute bottom-3.5 right-2 z-10">
          {task.reading ? (
            <button
              type="button"
              onClick={() => setSheet(true)}
              aria-label={`This week’s reading for ${task.name}`}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full',
                done ? 'bg-white/50 text-foreground' : 'bg-muted text-kesar-deep',
              )}
            >
              <BookOpen className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <a
              href={task.link!}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isVideo(task.link!) ? `Play ${task.name}` : `Open link for ${task.name}`}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-full',
                done ? 'bg-white/50 text-kumkum' : 'bg-muted text-kumkum',
              )}
            >
              {isVideo(task.link!) ? <PlayCircle className="h-[18px] w-[18px]" /> : <ExternalLink className="h-[18px] w-[18px]" />}
            </a>
          )}
        </span>
      )}

      {task.reading && (
        <Drawer open={sheet} onOpenChange={setSheet}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle className="font-display text-[24px] font-extrabold">{task.name}</DrawerTitle>
              <DrawerDescription>This week’s reading</DrawerDescription>
            </DrawerHeader>
            <div className="px-4 pb-8">
              <p className="whitespace-pre-wrap text-[18px] leading-relaxed">{task.reading}</p>
              <div className="mt-6 flex flex-col gap-2">
                {task.link && (
                  <a
                    href={task.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    style={{ ['--lip' as string]: 'var(--kesar-deep)' }}
                    className="press flex h-12 items-center justify-center gap-2 rounded-2xl bg-kesar font-semibold text-white"
                  >
                    Read it now
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!done) tap()
                    setSheet(false)
                  }}
                  className="press flex h-12 items-center justify-center rounded-2xl border-2 border-stone bg-white font-semibold"
                >
                  {done ? 'Done' : 'Mark as read'}
                </button>
              </div>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </li>
  )
}

function shortDay(d: string): string {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
