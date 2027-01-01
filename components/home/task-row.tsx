'use client'

import { useState } from 'react'
import { BellIcon, Check, ExternalLink, PlayCircle, VanchanIcon } from '@/components/icons'
import { LinkPreviewSheet } from '@/components/home/link-preview-sheet'
import { VideoSheet } from '@/components/home/video-sheet'
import { useSwipe } from '@/components/home/use-swipe'
import type { ReminderPref } from '@/lib/dal/push'
import { cn } from '@/lib/utils'

export interface TaskData {
  id: string
  name: string
  oneTime: boolean
  link: string | null
  /** This week's reading for Vanchan tasks. */
  reading?: string
}

const tapArea = 'group/tap flex h-11 min-w-11 shrink-0 items-center justify-center'
const press = 'flex items-center justify-center text-tint transition-[scale,opacity] duration-150 group-active/tap:scale-90 group-active/tap:opacity-60'

/** '19:00' as '7:00 pm'. */
const clock = (t: string) => new Date(`2000-01-01T${t}`).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' })
const isVideo = (url: string) => /youtube\.com|youtu\.be/.test(url)

/** A task as one divided row inside the flat "Today's Aahanik" / "Bonus Rajipo" list. */
export function TaskRow({
  task,
  done,
  disabled,
  onToggle,
  reminder,
  onReminder,
}: {
  task: TaskData
  done: boolean
  disabled?: boolean
  onToggle: () => void
  /** This task's saved reminder, if any. Its time shows on the row while it is on. */
  reminder?: ReminderPref
  onReminder: () => void
}) {
  const [linkSheet, setLinkSheet] = useState(false)
  const [videoSheet, setVideoSheet] = useState(false)
  const [pop, setPop] = useState(false)
  // The reading expands inline below the row, instead of opening a sheet.
  const [expanded, setExpanded] = useState(false)
  const action = task.reading ? 'reading' : task.link ? (isVideo(task.link) ? 'video' : 'link') : null

  const toggle = () => {
    if (!done) setPop(true)
    onToggle()
  }
  // Swiping only ever marks a task done. Undoing takes a tap, so a stray swipe can't lose a tick.
  const swipe = useSwipe(toggle, !done && !disabled)

  return (
    <li id={`t-${task.id}`} className="scroll-mt-24">
      <div className="group/swipe relative overflow-hidden">
        {/* Behind the row, seen while it is swiped aside: grey, then orange once letting go marks it done. */}
        <div aria-hidden className="invisible absolute inset-y-0 left-0 right-1 flex items-center bg-surface-elevated pl-6 text-muted-foreground transition-colors duration-150 group-data-swipe/swipe:visible group-data-[swipe=ready]/swipe:bg-brand-600 group-data-[swipe=ready]/swipe:text-white">
          <Check weight="bold" className="h-6 w-6 scale-75 transition-transform duration-150 ease-(--ease-out) group-data-[swipe=ready]/swipe:scale-100" />
        </div>
        {/* Pressing the tick button lights up the whole row, like a list row on a phone. */}
        <div
          ref={swipe.row}
          {...swipe.handlers}
          className={cn(
            // Below 360px the row tightens, so a long word in the name never runs under the buttons.
            'relative flex touch-pan-y items-center pr-4 transition-colors duration-150 max-[359px]:pr-3',
            done ? 'bg-surface-elevated has-[>button:active]:bg-hairline' : 'bg-background has-[>button:active]:bg-surface-elevated',
          )}
        >
          <button
            type="button"
            onClick={toggle}
            disabled={disabled}
            aria-pressed={done}
            className="group flex min-w-0 flex-1 items-center gap-3 py-3.5 pl-4 pr-2 text-left max-[359px]:pr-0 -outline-offset-2 disabled:opacity-50"
          >
            <span className="flex h-6 w-6 shrink-0 items-center justify-center">
              <span
                onAnimationEnd={() => setPop(false)}
                className={cn(
                  'flex h-6 w-6 items-center justify-center rounded-lg border-2 transition-[border-color,background-color,box-shadow,scale] duration-100 group-active:scale-90',
                  done
                    ? 'border-brand-600 bg-brand-600 text-white'
                    : 'border-outline bg-background hover:border-brand-600',
                  pop && done && 'tick-pop',
                )}
              >
                <Check aria-hidden weight="bold" className={cn('h-3.5 w-3.5 transition-[opacity,transform] duration-100', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')} />
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  'block font-display text-body font-normal',
                  done ? 'text-muted-foreground line-through' : 'text-ink',
                )}
              >
                {task.name}
              </span>
              </span>
          </button>

          {/* Only what this task has: its reminder time, then its reading, video or link. */}
          <span className="flex shrink-0 items-center">
            {reminder?.enabled && (
              <button type="button" onClick={onReminder} aria-label={`Edit reminder for ${task.name}, ${clock(reminder.time)}`} className={tapArea}>
                <span className={cn(press, 'gap-1 text-xs font-medium tabular-nums')}>
                  <BellIcon weight="fill" className="h-4 w-4" />
                  {clock(reminder.time)}
                </span>
              </button>
            )}
            {action === 'reading' && (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-expanded={expanded}
                aria-label={`This week’s reading for ${task.name}`}
                className={cn(tapArea, '-mr-3')}
              >
                <VanchanIcon className={cn(press, 'h-5 w-5')} />
              </button>
            )}
            {action === 'video' && (
              <button type="button" onClick={() => setVideoSheet(true)} aria-label={`Play ${task.name}`} className={cn(tapArea, '-mr-3')}>
                <PlayCircle className={cn(press, 'h-5 w-5')} />
              </button>
            )}
            {action === 'link' && (
              <button type="button" onClick={() => setLinkSheet(true)} aria-label={`Open link for ${task.name}`} className={cn(tapArea, '-mr-3')}>
                <ExternalLink className={cn(press, 'h-5 w-5')} />
              </button>
            )}
          </span>
        </div>
      </div>

      {task.reading && expanded && (
        <div className="px-4 pb-4">
          <div className="rounded-lg border border-hairline bg-surface-elevated p-4">
            <div className="mb-2 flex items-center gap-1.5">
              <VanchanIcon className="h-3.5 w-3.5 text-tint" />
              <span className="text-xs font-semibold uppercase tracking-wide text-tint">This Week&apos;s Vanchan</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink">{task.reading}</p>
            {task.link && (
              <a
                href={task.link}
                target="_blank"
                rel="noopener noreferrer"
                className="relative mt-3 inline-flex items-center gap-1.5 rounded-full bg-brand-700 after:absolute after:-inset-y-2.5 after:inset-x-0 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-brand-solid_hover active:scale-95"
              >
                <ExternalLink className="h-3 w-3" />
                Read
              </a>
            )}
          </div>
        </div>
      )}

      {action === 'link' && <LinkPreviewSheet taskName={task.name} url={task.link!} isOpen={linkSheet} onOpenChange={setLinkSheet} />}
      {action === 'video' && <VideoSheet taskName={task.name} url={task.link!} isOpen={videoSheet} onOpenChange={setVideoSheet} />}
    </li>
  )
}
