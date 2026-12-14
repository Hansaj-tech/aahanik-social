'use client'

import { useState } from 'react'
import { BookOpen, Check, ExternalLink, Flame, Play } from 'lucide-react'
import { Drawer, DrawerContent, DrawerDescription, DrawerHeader, DrawerTitle } from '@/components/ui/drawer'
import { cn } from '@/lib/utils'

export interface RowData {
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

/** One task in a checklist. The row ticks; the trailing button opens the link or reading and never ticks. */
export function TaskRow({ task, done, streak, onToggle }: { task: RowData; done: boolean; streak: number; onToggle: () => void }) {
  const [sheet, setSheet] = useState(false)
  const hasAction = !!(task.reading || task.link)

  return (
    <li id={`t-${task.id}`} className="flex scroll-mt-24 items-center">
      <button
        type="button"
        onClick={onToggle}
        aria-pressed={done}
        className="group flex min-h-[60px] min-w-0 flex-1 items-center gap-3 py-2.5 pl-4 pr-2 text-left transition-colors duration-150 active:bg-surface"
      >
        <span
          className={cn(
            'flex h-[26px] w-[26px] shrink-0 items-center justify-center rounded-full border-2 transition-[background-color,border-color,transform] duration-150 ease-[var(--ease-out)] group-active:scale-90',
            done ? 'border-kesar bg-kesar text-white' : 'border-[#d4cbc4] bg-white',
          )}
        >
          <Check
            aria-hidden
            strokeWidth={3}
            className={cn('h-3.5 w-3.5 transition-[opacity,transform] duration-150 ease-[var(--ease-out)]', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')}
          />
        </span>
        <span className="min-w-0 flex-1">
          <span className={cn('block text-[16px] font-medium leading-snug transition-colors duration-150', done ? 'text-muted-foreground line-through decoration-[#cfc6bf]' : 'text-foreground')}>
            {task.name}
          </span>
          <span className="mt-0.5 flex items-center gap-2 text-[13px] text-muted-foreground">
            {streak > 1 ? (
              <span className="inline-flex items-center gap-1">
                <Flame className="h-3 w-3 text-kesar" />
                {streak}-day streak
              </span>
            ) : task.oneTime ? (
              <span>One-time{task.endDate ? `, until ${shortDay(task.endDate)}` : ''}</span>
            ) : task.reading ? (
              <span>This week’s reading inside</span>
            ) : null}
          </span>
        </span>
        <span
          className={cn(
            'shrink-0 rounded-full px-2 py-0.5 text-[12px] font-semibold tabular-nums transition-colors duration-150',
            done ? 'bg-kesar/10 text-kesar-deep' : 'bg-surface text-muted-foreground',
          )}
        >
          +{task.points}
        </span>
      </button>

      {hasAction && (
        <span className="shrink-0 pr-2">
          {task.reading ? (
            <button
              type="button"
              onClick={() => setSheet(true)}
              aria-label={`This week’s reading for ${task.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface"
            >
              <BookOpen className="h-[18px] w-[18px]" />
            </button>
          ) : (
            <a
              href={task.link!}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={isVideo(task.link!) ? `Play ${task.name}` : `Open link for ${task.name}`}
              className="flex h-10 w-10 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-surface"
            >
              {isVideo(task.link!) ? <Play className="h-[17px] w-[17px]" /> : <ExternalLink className="h-[17px] w-[17px]" />}
            </a>
          )}
        </span>
      )}

      {task.reading && (
        <Drawer open={sheet} onOpenChange={setSheet}>
          <DrawerContent>
            <DrawerHeader className="text-left">
              <DrawerTitle className="font-display text-[22px] font-extrabold">{task.name}</DrawerTitle>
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
                    className="flex h-12 items-center justify-center gap-2 rounded-xl bg-ink font-semibold text-white transition-transform duration-150 active:scale-[0.98]"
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
                  className="flex h-12 items-center justify-center rounded-xl border border-hairline font-semibold transition-transform duration-150 active:scale-[0.98]"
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

function shortDay(d: string): string {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
