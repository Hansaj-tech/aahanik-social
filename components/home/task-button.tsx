'use client'

import { useState } from 'react'
import { BookOpen, Check, ExternalLink, Flame, Play } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

export interface TaskData {
  id: string
  name: string
  points: number
  oneTime: boolean
  link: string | null
  /** This week's reading for Vanchan tasks. */
  reading?: string
}

const isVideo = (url: string) => /youtube\.com|youtu\.be/.test(url)

/** A task as a button inside its section card. Tapping ticks it; the corner icon opens the link or reading. */
export function TaskButton({
  task,
  done,
  streak,
  disabled,
  onToggle,
  className,
}: {
  task: TaskData
  done: boolean
  streak: number
  disabled?: boolean
  onToggle: () => void
  className?: string
}) {
  const [sheet, setSheet] = useState(false)
  const action = task.reading ? 'reading' : task.link ? (isVideo(task.link) ? 'video' : 'link') : null

  return (
    <li id={`t-${task.id}`} className={cn('relative scroll-mt-24', className)}>
      <button
        type="button"
        onClick={onToggle}
        disabled={disabled}
        aria-pressed={done}
        className={cn(
          'flex h-full min-h-[84px] w-full flex-col justify-between gap-2 rounded-2xl p-3 text-left ring-1 transition-[background-color,box-shadow,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:opacity-50',
          done ? 'bg-kesar/[0.08] ring-kesar/40' : 'bg-surface ring-transparent',
        )}
      >
        <span className={cn('pr-8 text-[15px] font-medium leading-snug', done ? 'text-ink' : 'text-ink')}>{task.name}</span>
        <span className="flex items-center justify-between">
          <span
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-150',
              done ? 'bg-kesar text-white' : 'bg-white ring-1 ring-[#d9d0c9]',
            )}
          >
            <Check aria-hidden strokeWidth={3} className={cn('h-3.5 w-3.5 transition-[opacity,transform] duration-150', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')} />
          </span>
          <span className="flex items-center gap-2 text-[12px] tabular-nums text-muted-foreground">
            {streak > 1 && (
              <span className="inline-flex items-center gap-0.5">
                <Flame className="h-3 w-3 text-kesar" />
                {streak}
              </span>
            )}
            <span className={cn(done && 'font-semibold text-kesar-deep')}>+{task.points}</span>
          </span>
        </span>
      </button>

      {action && (
        <span className="absolute right-1.5 top-1.5 z-10">
          {action === 'reading' ? (
            <button
              type="button"
              onClick={() => setSheet(true)}
              aria-label={`This week’s reading for ${task.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white"
            >
              <BookOpen className="h-4 w-4" />
            </button>
          ) : (
            <a
              href={task.link!}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={action === 'video' ? `Play ${task.name}` : `Open link for ${task.name}`}
              className="flex h-9 w-9 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white"
            >
              {action === 'video' ? <Play className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
            </a>
          )}
        </span>
      )}

      {task.reading && (
        <Drawer open={sheet} onOpenChange={setSheet}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle className="font-display text-[22px] font-bold">{task.name}</DrawerTitle>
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
                    className="flex h-12 items-center justify-center gap-2 rounded-2xl bg-ink font-semibold text-white transition-transform duration-150 active:scale-[0.98]"
                  >
                    Read it now
                    <ExternalLink className="h-4 w-4" />
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    if (!done) onToggle()
                    setSheet(false)
                  }}
                  className="flex h-12 items-center justify-center rounded-2xl bg-surface font-semibold transition-transform duration-150 active:scale-[0.98]"
                >
                  {done ? 'Close' : 'Mark as read'}
                </button>
              </div>
            </div>
          </DrawerContent>
        </Drawer>
      )}
    </li>
  )
}
