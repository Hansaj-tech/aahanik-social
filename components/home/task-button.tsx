'use client'

import { useState } from 'react'
import { VanchanIcon, Check, ExternalLink, StreakIcon, Play } from '@/components/icons'
import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Button } from '@/components/base/buttons/button'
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
  bonus,
  streak,
  disabled,
  onToggle,
  className,
}: {
  task: TaskData
  done: boolean
  /** Bonus tasks show their points in marigold; main tasks in grey, then the section colour once done. */
  bonus?: boolean
  streak: number
  disabled?: boolean
  onToggle: () => void
  className?: string
}) {
  const [sheet, setSheet] = useState(false)
  // Pop only when this tap ticks it, never on load.
  const [pop, setPop] = useState(false)
  const action = task.reading ? 'reading' : task.link ? (isVideo(task.link) ? 'video' : 'link') : null

  return (
    <li id={`t-${task.id}`} className={cn('relative scroll-mt-24', className)}>
      <button
        type="button"
        onClick={() => {
          if (!done) setPop(true)
          onToggle()
        }}
        disabled={disabled}
        aria-pressed={done}
        className={cn(
          'flex h-full min-h-[100px] w-full flex-col justify-between gap-2 rounded-2xl p-3 text-left ring-1 transition-[background-color,box-shadow,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97] disabled:opacity-50',
          done ? 'bg-(--tone-soft) ring-(--tone)/20' : 'bg-surface ring-transparent',
        )}
      >
        <span className={cn('text-body leading-snug text-ink', action && 'pr-6')}>{task.name}</span>
        <span className="flex h-6 items-center justify-between">
          <span
            onAnimationEnd={() => setPop(false)}
            className={cn(
              'flex h-6 w-6 items-center justify-center rounded-full transition-colors duration-150',
              done ? 'bg-(--tone) text-white' : 'bg-white ring-1 ring-zinc-300',
              pop && done && 'tick-pop',
            )}
          >
            <Check aria-hidden weight="bold" className={cn('h-3.5 w-3.5 transition-[opacity,transform] duration-150', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')} />
          </span>
          <span className="flex items-center gap-2 text-caption leading-none tabular-nums text-muted-foreground">
            {streak > 1 && (
              <span className="inline-flex items-center gap-1">
                <StreakIcon className="h-3 w-3 text-genda" />
                {streak}
              </span>
            )}
            <span className={cn(bonus ? 'rounded-full bg-genda-soft px-2 py-1 font-medium text-genda-deep' : done && 'font-medium text-(--tone)')}>+{task.points}</span>
          </span>
        </span>
      </button>

      {action && (
        <span className="absolute -right-0.5 top-px z-10">
          {action === 'reading' ? (
            <button
              type="button"
              onClick={() => setSheet(true)}
              aria-label={`This week’s reading for ${task.name}`}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white"
            >
              <VanchanIcon className="h-4 w-4" />
            </button>
          ) : (
            <a
              href={task.link!}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={action === 'video' ? `Play ${task.name}` : `Open link for ${task.name}`}
              className="flex h-11 w-11 items-center justify-center rounded-full text-ink-soft transition-colors hover:bg-white"
            >
              {action === 'video' ? <Play className="h-4 w-4" /> : <ExternalLink className="h-4 w-4" />}
            </a>
          )}
        </span>
      )}

      {task.reading && (
        <ModalOverlay isOpen={sheet} onOpenChange={setSheet} isDismissable className="px-0 pb-0 [--modal-pb:0px] sm:px-8 sm:pb-(--modal-pb) sm:[--modal-pb:32px]">
          <Modal className={(s) => cn('rounded-b-none rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]', s.isEntering && 'max-sm:slide-in-from-bottom', s.isExiting && 'max-sm:slide-out-to-bottom')}>
            <Dialog aria-label={`${task.name}: this week’s reading`} className="pb-[env(safe-area-inset-bottom)]">
              <span aria-hidden className="mx-auto mt-3 block h-1 w-10 rounded-full bg-hairline" />
              <header className="px-4 pb-4 pt-4 text-left">
                <Heading slot="title" className="font-display text-heading">
                  {task.name}
                </Heading>
                <p className="text-body text-muted-foreground">This week’s reading</p>
              </header>
              <div className="px-4 pb-8">
                <p className="whitespace-pre-wrap text-body leading-relaxed">{task.reading}</p>
                <div className="mt-6 flex flex-col gap-2">
                  {task.link && (
                    <Button href={task.link} target="_blank" rel="noopener noreferrer" size="lg" iconTrailing={ExternalLink}>
                      Read it now
                    </Button>
                  )}
                  <Button
                    size="lg"
                    color="secondary"
                    onPress={() => {
                      if (!done) onToggle()
                      setSheet(false)
                    }}
                  >
                    {done ? 'Close' : 'Mark as read'}
                  </Button>
                </div>
              </div>
            </Dialog>
          </Modal>
        </ModalOverlay>
      )}
    </li>
  )
}
