'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Toggle } from '@/components/base/toggle/toggle'
import { Input } from '@/components/base/input/input'
import { chip } from '@/components/segmented'
import { saveReminderAction } from '@/app/actions/push'
import type { ReminderPref } from '@/lib/dal/push'

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

export const BLANK_REMINDER = (activityId: string): ReminderPref => ({ activityId, enabled: false, time: '06:00', daysOfWeek: [] })

/** One task's reminder: on/off, time, and which days — saves itself on every change. */
export function ReminderEditor({
  activityId,
  taskName,
  pref,
  onSaved,
}: {
  activityId: string
  taskName: string
  pref?: ReminderPref
  onSaved?: (pref: ReminderPref) => void
}) {
  const base = pref ?? BLANK_REMINDER(activityId)
  const [enabled, setEnabled] = useState(base.enabled)
  const [time, setTime] = useState(base.time)
  const [daysOfWeek, setDaysOfWeek] = useState(base.daysOfWeek)
  const [custom, setCustom] = useState(base.daysOfWeek.length > 0)
  const [pending, start] = useTransition()

  const save = (next: ReminderPref) =>
    start(async () => {
      const res = await saveReminderAction(next)
      if (!res.ok) toast.error(res.error)
      else onSaved?.(next)
    })

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-body font-medium">{taskName}</p>
        <Toggle
          size="md"
          isSelected={enabled}
          isDisabled={pending}
          onChange={(v) => {
            setEnabled(v)
            save({ activityId, enabled: v, time, daysOfWeek })
          }}
        />
      </div>
      {enabled && (
        <div className="flex flex-col gap-2">
          <Input
            aria-label={`Reminder time for ${taskName}`}
            type="time"
            value={time}
            onChange={(v) => {
              setTime(v)
              save({ activityId, enabled, time: v, daysOfWeek })
            }}
          />
          <button type="button" onClick={() => setCustom((c) => !c)} className="self-start text-caption text-muted-foreground underline-offset-4 hover:underline">
            {custom ? 'Every day' : 'Pick specific days'}
          </button>
          {custom && (
            <div className="flex gap-1.5">
              {DAY_LABELS.map((label, i) => {
                const on = daysOfWeek.includes(i)
                return (
                  <button
                    key={i}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      const next = on ? daysOfWeek.filter((d) => d !== i) : [...daysOfWeek, i].sort()
                      setDaysOfWeek(next)
                      save({ activityId, enabled, time, daysOfWeek: next })
                    }}
                    className={chip(on)}
                  >
                    {label}
                  </button>
                )
              })}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
