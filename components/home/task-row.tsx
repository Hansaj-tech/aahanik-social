'use client'

import { useState } from 'react'
import { VanchanIcon, Check, ExternalLink, StreakIcon, Play, BellIcon } from '@/components/icons'
import { ChevronDown, ChevronUp, PlayCircle, Bell, BellOff } from 'lucide-react'
import { Heading } from 'react-aria-components'
import { Dialog, Modal, ModalOverlay } from '@/components/application/modals/modal'
import { Button } from '@/components/base/buttons/button'
import { ReminderEditor, BLANK_REMINDER } from '@/components/reminders/reminder-editor'
import { LinkPreviewSheet } from '@/components/home/link-preview-sheet'
import { VideoSheet } from '@/components/home/video-sheet'
import type { ReminderPref } from '@/lib/dal/push'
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

/** A task as one divided row inside the flat "Today's Aahanik" / "Bonus Rajipo" list. */
export function TaskRow({
  task,
  done,
  bonus,
  streak,
  disabled,
  onToggle,
  reminder,
  onReminderSaved,
  variant = 'classic',
}: {
  task: TaskData
  done: boolean
  bonus?: boolean
  streak: number
  disabled?: boolean
  onToggle: () => void
  /** This task's saved reminder, if any — lets the bell show whether one's on. */
  reminder?: ReminderPref
  onReminderSaved?: (pref: ReminderPref) => void
  /** 'new' mirrors the sibling app's ActivityRow (checkbox size/color, text size, pill
   * action buttons, inline streak text) pixel-for-pixel. 'classic' keeps this app's
   * pre-redesign look, for the design-pref toggle (components/design-pref.tsx). */
  variant?: 'classic' | 'new'
}) {
  const [sheet, setSheet] = useState(false)
  const [linkSheet, setLinkSheet] = useState(false)
  const [videoSheet, setVideoSheet] = useState(false)
  const [reminderSheet, setReminderSheet] = useState(false)
  const [pop, setPop] = useState(false)
  // 'new' expands the reading inline below the row (the sibling's ActivityRow panel),
  // instead of opening a bottom sheet — 'classic' keeps the sheet (`sheet` above).
  const [expanded, setExpanded] = useState(false)
  const isNew = variant === 'new'
  const action = task.reading ? 'reading' : task.link ? (isVideo(task.link) ? 'video' : 'link') : null
  const pref = reminder ?? BLANK_REMINDER(task.id)
  // This task's own private streak (not the day streak) as a marigold ring around its
  // checkbox — grows with how many days running this specific task has been ticked,
  // same tiers as the profile avatar's streak aura.
  const aura =
    streak < 1
      ? undefined
      : streak >= 30
        ? 'shadow-[0_0_0_2px_var(--color-genda),0_0_8px_2px_rgba(245,166,35,0.5)]'
        : streak >= 7
          ? 'shadow-[0_0_0_2px_var(--color-genda)]'
          : 'shadow-[0_0_0_1.5px_var(--color-genda-soft)]'

  return (
    <li id={`t-${task.id}`} className="scroll-mt-24">
      <div className={cn('flex items-center gap-3 px-4 py-3.5', isNew && done && 'bg-orange-50/60 dark:bg-surface-elevated/60')}>
        <button
          type="button"
          onClick={() => {
            if (!done) setPop(true)
            onToggle()
          }}
          disabled={disabled}
          aria-pressed={done}
          className="flex min-w-0 flex-1 items-center gap-3 text-left disabled:opacity-50"
        >
          <span className={cn('relative flex shrink-0 items-center justify-center', isNew ? 'h-6 w-6' : 'h-5 w-5')}>
            <span
              onAnimationEnd={() => setPop(false)}
              className={cn(
                'flex items-center justify-center border-2 transition-all duration-150',
                isNew ? 'h-6 w-6 rounded-lg active:scale-95' : 'h-5 w-5 rounded-md',
                done
                  ? isNew
                    ? 'border-orange-500 bg-orange-500 text-white dark:border-genda dark:bg-genda'
                    : 'border-brand-700 bg-brand-700 text-white'
                  : isNew
                    ? 'border-orange-200 bg-white hover:border-orange-400 dark:border-hairline dark:bg-background dark:hover:border-genda'
                    : 'border-hairline bg-background',
                aura,
                pop && done && 'tick-pop',
              )}
            >
              <Check aria-hidden weight="bold" className={cn('h-3.5 w-3.5 transition-[opacity,transform] duration-150', done ? 'scale-100 opacity-100' : 'scale-90 opacity-0')} />
            </span>
            {pop && done && (
              <span aria-hidden className="pointer-events-none absolute inset-0">
                <span className="tick-ring absolute inset-0 rounded-md" style={{ '--spark': bonus || isNew ? 'var(--color-genda)' : 'var(--color-brand-700)' } as React.CSSProperties} />
                {[0, 60, 120, 180, 240, 300].map((deg) => (
                  <span
                    key={deg}
                    className={cn('tick-spark absolute left-1/2 top-1/2 h-1 w-1 -ml-0.5 -mt-0.5 rounded-full', bonus || isNew ? 'bg-genda' : 'bg-brand-700')}
                    style={{ '--a': `${deg}deg` } as React.CSSProperties}
                  />
                ))}
              </span>
            )}
          </span>
          {isNew ? (
            <span className="min-w-0 flex-1">
              <span
                className={cn(
                  'block truncate text-sm font-medium leading-snug',
                  done ? 'text-orange-300 line-through dark:text-muted-foreground' : 'text-orange-900 dark:text-ink',
                )}
              >
                {task.name}
              </span>
              {streak > 0 && <span className="text-xs font-medium text-orange-500 dark:text-genda">🔥 {streak} day streak</span>}
            </span>
          ) : (
            <span className={cn('truncate text-body font-medium leading-snug', done ? 'text-muted-foreground line-through' : 'text-ink')}>{task.name}</span>
          )}
        </button>

        <span className="flex shrink-0 items-center gap-1.5">
          {!isNew && streak > 1 && (
            <span className="inline-flex items-center gap-1 text-caption tabular-nums text-muted-foreground">
              <StreakIcon className="h-3 w-3 text-genda" />
              {streak}
            </span>
          )}

          {action === 'reading' &&
            (isNew ? (
              <button
                type="button"
                onClick={() => setExpanded((v) => !v)}
                aria-label={`This week’s reading for ${task.name}`}
                className={cn(
                  'flex flex-shrink-0 items-center gap-0.5 rounded-xl px-2 py-1.5 transition-all active:scale-95',
                  expanded ? 'bg-orange-500 text-white dark:bg-genda' : 'bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-brand-50 dark:text-brand-700',
                )}
              >
                <VanchanIcon className="h-3.5 w-3.5" />
                {expanded ? <ChevronUp className="h-3 w-3" /> : <ChevronDown className="h-3 w-3" />}
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setSheet(true)}
                aria-label={`This week’s reading for ${task.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100"
              >
                <VanchanIcon className="h-4 w-4" />
              </button>
            ))}
          {action === 'video' &&
            (isNew ? (
              <button
                type="button"
                onClick={() => setVideoSheet(true)}
                aria-label={`Play ${task.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-orange-100 text-orange-700 transition-all hover:bg-orange-200 active:scale-95 dark:bg-brand-50 dark:text-brand-700"
              >
                <PlayCircle className="h-4 w-4" strokeWidth={2} />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => setVideoSheet(true)}
                aria-label={`Play ${task.name}`}
                className="flex h-7 w-7 items-center justify-center rounded-full bg-brand-50 text-brand-700 transition-colors hover:bg-brand-100"
              >
                <Play className="h-4 w-4" />
              </button>
            ))}
          {action === 'link' && (
            <button
              type="button"
              onClick={() => setLinkSheet(true)}
              aria-label={`Open link for ${task.name}`}
              className={cn(
                'flex h-7 w-7 items-center justify-center rounded-full transition-all',
                isNew ? 'bg-orange-100 text-orange-700 hover:bg-orange-200 active:scale-95 dark:bg-brand-50 dark:text-brand-700' : 'bg-brand-50 text-brand-700 hover:bg-brand-100',
              )}
            >
              <ExternalLink className="h-4 w-4" />
            </button>
          )}

          <button
            type="button"
            onClick={() => setReminderSheet(true)}
            aria-label={pref.enabled ? `Edit reminder for ${task.name}, ${pref.time}` : `Set a reminder for ${task.name}`}
            className={cn(
              'flex shrink-0 items-center transition-all',
              isNew ? 'gap-1 rounded-xl px-2 py-1.5 text-xs font-medium active:scale-95' : 'h-7 w-7 justify-center rounded-full',
              pref.enabled
                ? isNew
                  ? 'bg-orange-100 text-orange-700 hover:bg-orange-200 dark:bg-brand-50 dark:text-brand-700'
                  : 'bg-brand-50 text-brand-700 hover:bg-brand-100'
                : isNew
                  ? 'text-orange-400 hover:bg-orange-50 hover:text-orange-600 dark:text-ink-soft dark:hover:bg-surface'
                  : 'text-ink-soft hover:bg-surface',
            )}
          >
            {isNew ? (
              pref.enabled ? (
                <Bell className="h-3 w-3 fill-orange-500 text-orange-500 dark:fill-brand-700 dark:text-brand-700" strokeWidth={2} />
              ) : (
                <BellOff className="h-3.5 w-3.5" strokeWidth={2} />
              )
            ) : (
              <BellIcon className="h-4 w-4" />
            )}
            {isNew && pref.enabled && pref.time}
          </button>

          <span
            className={cn(
              'font-medium leading-none tabular-nums',
              isNew ? 'rounded-lg px-2 py-1 text-xs font-bold' : 'rounded-md px-2 py-0.5 text-caption',
              isNew
                ? done
                  ? 'bg-orange-100 text-orange-400 dark:bg-surface-elevated dark:text-muted-foreground'
                  : 'bg-orange-50 text-orange-500 dark:bg-genda-soft dark:text-genda-deep'
                : bonus
                  ? 'bg-genda-soft text-genda-deep'
                  : 'bg-brand-50 text-brand-800',
            )}
          >
            +{task.points}
          </span>
        </span>
      </div>

      {isNew && task.reading && expanded && (
        <div className="px-4 pb-4">
          <div className="rounded-2xl border border-orange-100 bg-orange-50 p-3.5 dark:border-divider dark:bg-surface-elevated">
            <div className="mb-2 flex items-center gap-1.5">
              <VanchanIcon className="h-3.5 w-3.5 text-orange-500 dark:text-genda" />
              <span className="text-xs font-semibold uppercase tracking-wide text-orange-600 dark:text-genda-deep">This Week&apos;s Vanchan</span>
            </div>
            <p className="whitespace-pre-wrap text-sm leading-relaxed text-orange-900 dark:text-ink">{task.reading}</p>
            {task.link && (
              <a
                href={task.link}
                target="_blank"
                rel="noopener noreferrer"
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-orange-500 px-3 py-1.5 text-xs font-semibold text-white transition-all hover:bg-orange-600 active:scale-95 dark:bg-genda"
              >
                <ExternalLink className="h-3 w-3" />
                Read
              </a>
            )}
          </div>
        </div>
      )}

      {!isNew && task.reading && (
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

      {action === 'link' && <LinkPreviewSheet taskName={task.name} url={task.link!} isOpen={linkSheet} onOpenChange={setLinkSheet} />}
      {action === 'video' && <VideoSheet taskName={task.name} url={task.link!} isOpen={videoSheet} onOpenChange={setVideoSheet} />}

      <ModalOverlay isOpen={reminderSheet} onOpenChange={setReminderSheet} isDismissable className="px-0 pb-0 [--modal-pb:0px] sm:px-8 sm:pb-(--modal-pb) sm:[--modal-pb:32px]">
        <Modal className={(s) => cn('rounded-b-none rounded-t-[28px] sm:max-w-lg sm:rounded-[28px]', s.isEntering && 'max-sm:slide-in-from-bottom', s.isExiting && 'max-sm:slide-out-to-bottom')}>
          <Dialog aria-label={`Reminder for ${task.name}`} className="pb-[env(safe-area-inset-bottom)]">
            <span aria-hidden className="mx-auto mt-3 block h-1 w-10 rounded-full bg-hairline" />
            <div className="px-4 pb-8 pt-4">
              <ReminderEditor activityId={task.id} taskName={task.name} pref={pref} onSaved={onReminderSaved} />
            </div>
          </Dialog>
        </Modal>
      </ModalOverlay>
    </li>
  )
}
