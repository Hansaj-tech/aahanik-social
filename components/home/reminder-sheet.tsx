'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { saveRemindersAction } from '@/app/actions/push'
import { Button } from '@/components/base/buttons/button'
import { Select } from '@/components/base/select/select'
import { Toggle } from '@/components/base/toggle/toggle'
import { X } from '@/components/icons'
import { Sheet } from '@/components/sheet'
import type { ReminderPref } from '@/lib/dal/push'

/** The time suggested for each task. */
const USUAL: Record<string, string> = {
  'mansi-1': '06:00',
  'mangla-aarti': '06:00',
  pooja: '06:30',
  'morning-aarti': '07:00',
  'vachnamrut-vanchan': '08:00',
  'mansi-2': '11:00',
  'rajbhog-aarti': '11:00',
  'mansi-3': '16:00',
  'swamini-vato-vanchan': '18:00',
  'evening-aarti': '19:00',
  'mansi-4': '19:00',
  'nitya-prerna-shravan': '20:00',
  'shayan-aarti': '20:30',
  chesta: '21:00',
  'mansi-5': '21:00',
}
const usual = (id: string) => USUAL[id] ?? '07:00'
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const field = 'h-11 shrink-0 rounded-xl px-3 text-body tabular-nums text-ink'

/** Pick a task and a time, save, and it joins the list. One switch sets all the main tasks. */
export function ReminderSheet({
  tasks,
  reminders,
  isOpen,
  onClose,
  onChange,
}: {
  tasks: { id: string; name: string; kind: string }[]
  reminders: Map<string, ReminderPref>
  isOpen: boolean
  onClose: () => void
  onChange: (prefs: ReminderPref[]) => void
}) {
  const [adding, setAdding] = useState<{ id: string; time: string } | null>(null)
  const isOn = (t: { id: string }) => !!reminders.get(t.id)?.enabled
  const on = tasks.filter(isOn)
  const off = tasks.filter((t) => !isOn(t))
  const main = tasks.filter((t) => t.kind === 'main')

  // Shown at once, and put back if it can't be saved.
  const save = async (prefs: ReminderPref[]) => {
    const before = prefs.map((p) => reminders.get(p.activityId) ?? { ...p, enabled: false })
    onChange(prefs)
    const res = await saveRemindersAction(prefs)
    if (res.ok) return
    onChange(before)
    toast.error(res.error)
  }

  const add = () => {
    if (!adding) return
    save([{ activityId: adding.id, enabled: true, time: adding.time, daysOfWeek: [] }])
    setAdding(null)
    requestAnimationFrame(() => document.getElementById(`reminder-${adding.id}`)?.scrollIntoView({ block: 'nearest' }))
  }

  // Leaves the ones already set as they are.
  const setMain = (enabled: boolean) =>
    save(main.filter((t) => isOn(t) !== enabled).map((t) => ({ activityId: t.id, enabled, time: reminders.get(t.id)?.time ?? usual(t.id), daysOfWeek: [] })))

  return (
    <Sheet
      title="Reminders"
      isOpen={isOpen}
      onClose={() => {
        setAdding(null)
        onClose()
      }}
      action={
        adding && (
          <Button size="lg" onPress={add} isDisabled={!adding.time} className="w-full">
            Save
          </Button>
        )
      }
    >
      {off.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          <Select
            aria-label="Aahanik to be reminded of"
            placeholder="Choose Aahanik"
            className="min-w-40 flex-1"
            items={off.map((t) => ({ id: t.id, label: t.name }))}
            selectedKey={adding?.id ?? null}
            onSelectionChange={(key) => key && setAdding({ id: String(key), time: usual(String(key)) })}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>
          {adding && (
            <input
              type="time"
              aria-label="Reminder time"
              value={adding.time}
              onChange={(e) => setAdding({ ...adding, time: e.target.value })}
              className={`${field} bg-primary max-[359px]:w-full shadow-xs ring-1 ring-primary ring-inset`}
            />
          )}
        </div>
      )}
      <div className="flex items-center justify-between gap-3 rounded-2xl border border-hairline p-4">
        <div>
          <p className="text-body font-medium">Basic Aahanik</p>
          <p className="text-caption text-muted-foreground">All {main.length}, each at its usual time</p>
        </div>
        <Toggle size="md" aria-label="Remind me of all basic Aahanik" isSelected={main.every(isOn)} onChange={setMain} />
      </div>
      {on.length > 0 && (
        <ul className="mt-4 divide-y divide-divider">
          {on.map((t) => {
            const pref = reminders.get(t.id)!
            return (
              <li key={t.id} id={`reminder-${t.id}`} className="flex items-center gap-1 py-2">
                <span className="min-w-0 flex-1">
                  <span className="block text-body">{t.name}</span>
                  {pref.daysOfWeek.length > 0 && <span className="block text-caption text-muted-foreground">{pref.daysOfWeek.map((d) => DAYS[d]).join(', ')}</span>}
                </span>
                <input
                  type="time"
                  aria-label={`Reminder time for ${t.name}`}
                  value={pref.time}
                  onChange={(e) => e.target.value && save([{ ...pref, time: e.target.value }])}
                  className={`${field} bg-surface-elevated`}
                />
                <button
                  type="button"
                  aria-label={`Remove reminder for ${t.name}`}
                  onClick={() => save([{ ...pref, enabled: false, daysOfWeek: [] }])}
                  className="-mr-3 flex h-11 w-11 shrink-0 items-center justify-center text-muted-foreground transition-[scale,opacity] duration-150 active:scale-90 active:opacity-60"
                >
                  <X className="h-5 w-5" />
                </button>
              </li>
            )
          })}
        </ul>
      )}
    </Sheet>
  )
}
