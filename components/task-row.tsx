'use client'

import { useState } from 'react'
import { BookOpen, Check, ChevronDown, ExternalLink, Flame, PlayCircle } from 'lucide-react'
import { cn } from '@/lib/utils'

export interface TaskRowData {
  id: string
  name: string
  points: number
  oneTime: boolean
  endDate: string | null
  link: string | null
  /** This week's reading for Vanchan tasks. */
  reading?: string
}

function linkKind(url: string): 'video' | 'link' {
  return /youtube\.com|youtu\.be/.test(url) ? 'video' : 'link'
}

export function TaskRow({
  task,
  done,
  streak,
  disabled,
  onToggle,
}: {
  task: TaskRowData
  done: boolean
  streak: number
  disabled?: boolean
  onToggle: () => void
}) {
  const [open, setOpen] = useState(false)
  const kind = task.link ? linkKind(task.link) : null

  return (
    <li id={`t-${task.id}`} className="scroll-mt-20">
      <div className="flex min-h-14 items-center gap-1 pr-2">
        <button
          type="button"
          onClick={onToggle}
          disabled={disabled}
          aria-pressed={done}
          className="flex min-h-14 min-w-0 flex-1 items-center gap-3 pl-4 text-left transition-colors hover:bg-muted/60 disabled:cursor-default"
        >
          <span
            className={cn(
              'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
              done ? 'border-[#c97806] bg-genda text-white' : 'border-[#d8c8bf] bg-white',
            )}
          >
            {done && <Check className="h-4 w-4" strokeWidth={3} />}
          </span>
          <span className="min-w-0 flex-1 py-2">
            <span className={cn('block text-[17px] leading-snug', done && 'text-muted-foreground')}>{task.name}</span>
            {(streak > 1 || task.oneTime) && (
              <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
                {streak > 1 && (
                  <span className="inline-flex items-center gap-0.5">
                    <Flame className="h-3 w-3 fill-genda text-genda" />
                    {streak} days
                  </span>
                )}
                {task.oneTime && <span>One-time{task.endDate ? `, until ${formatDay(task.endDate)}` : ''}</span>}
              </span>
            )}
          </span>
          <span className={cn('shrink-0 pr-1 text-[14px] tabular-nums', done ? 'font-semibold text-[#b86e00]' : 'text-muted-foreground')}>
            +{task.points}
          </span>
        </button>

        {task.reading && (
          <button
            type="button"
            onClick={() => setOpen((v) => !v)}
            aria-expanded={open}
            aria-label={`This week’s reading for ${task.name}`}
            className={cn(
              'flex h-10 shrink-0 items-center gap-1 rounded-full px-3 text-[14px] font-medium',
              open ? 'bg-kesar text-white' : 'bg-muted text-foreground hover:bg-stone',
            )}
          >
            <BookOpen className="h-4 w-4" />
            <ChevronDown className={cn('h-3.5 w-3.5 transition-transform', open && 'rotate-180')} />
          </button>
        )}
        {task.link && !task.reading && (
          <a
            href={task.link}
            target="_blank"
            rel="noopener noreferrer"
            aria-label={kind === 'video' ? `Play ${task.name}` : `Open link for ${task.name}`}
            className="flex h-10 shrink-0 items-center gap-1 rounded-full bg-muted px-3 text-[14px] font-medium text-foreground hover:bg-stone"
          >
            {kind === 'video' ? <PlayCircle className="h-4 w-4 text-kumkum" /> : <ExternalLink className="h-4 w-4" />}
            {kind === 'video' ? 'Play' : 'Open'}
          </a>
        )}
      </div>

      {task.reading && open && (
        <div className="mx-4 mb-3 rounded-xl bg-genda-soft px-4 py-3">
          <p className="text-[13px] font-medium text-muted-foreground">This week’s reading</p>
          <p className="mt-1 whitespace-pre-wrap text-[16px]">{task.reading}</p>
          {task.link && (
            <a
              href={task.link}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-2 inline-flex items-center gap-1.5 text-[15px] font-semibold text-kesar-deep hover:underline"
            >
              Read it now
              <ExternalLink className="h-4 w-4" />
            </a>
          )}
        </div>
      )}
    </li>
  )
}

function formatDay(d: string): string {
  return new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { day: 'numeric', month: 'short' })
}
