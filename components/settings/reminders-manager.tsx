'use client'

import { useState, useTransition } from 'react'
import { toast } from 'sonner'
import { Toggle } from '@/components/base/toggle/toggle'
import { Input } from '@/components/base/input/input'
import { chip } from '@/components/segmented'
import { saveReminderAction } from '@/app/actions/push'
import type { ReminderPref } from '@/lib/dal/push'

const DAY_LABELS = ['S', 'M', 'T', 'W', 'T', 'F', 'S']

interface Task {
  id: string
  name: string
}

function Row({ task, pref }: { task: Task; pref: ReminderPref }) {
  const [enabled, setEnabled] = useState(pref.enabled)
  const [time, setTime] = useState(pref.time)
  const [daysOfWeek, setDaysOfWeek] = useState(pref.daysOfWeek)
  const [custom, setCustom] = useState(pref.daysOfWeek.length > 0)
  const [pending, start] = useTransition()

  const save = (next: ReminderPref) =>
    start(async () => {
      const res = await saveReminderAction(next)
      if (!res.ok) toast.error(res.error)
    })

  return (
    <div className="flex flex-col gap-2 rounded-2xl border border-border p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="min-w-0 truncate text-body font-medium">{task.name}</p>
        <Toggle
          size="md"
          isSelected={enabled}
          isDisabled={pending}
          onChange={(v) => {
            setEnabled(v)
            save({ activityId: task.id, enabled: v, time, daysOfWeek })
          }}
        />
      </div>
      {enabled && (
        <div className="flex flex-col gap-2">
          <Input
            aria-label={`Reminder time for ${task.name}`}
            type="time"
            value={time}
            onChange={(v) => {
              setTime(v)
              save({ activityId: task.id, enabled, time: v, daysOfWeek })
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
                      save({ activityId: task.id, enabled, time, daysOfWeek: next })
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

export function RemindersManager({ tasks, prefs }: { tasks: Task[]; prefs: ReminderPref[] }) {
  const byId = new Map(prefs.map((p) => [p.activityId, p]))
  if (tasks.length === 0) return null

  return (
    <section className="rounded-[24px] bg-white p-6 shadow-card">
      <h2 className="font-display text-heading">Reminders</h2>
      <p className="mt-1 text-body text-muted-foreground">Get a nudge for a task you keep forgetting.</p>
      <div className="mt-4 flex flex-col gap-2">
        {tasks.map((t) => (
          <Row key={t.id} task={t} pref={byId.get(t.id) ?? { activityId: t.id, enabled: false, time: '06:00', daysOfWeek: [] }} />
        ))}
      </div>
    </section>
  )
}
