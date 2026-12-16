import { ReminderEditor, BLANK_REMINDER } from '@/components/reminders/reminder-editor'
import type { ReminderPref } from '@/lib/dal/push'

interface Task {
  id: string
  name: string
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
          <div key={t.id} className="rounded-2xl border border-border p-3">
            <ReminderEditor taskName={t.name} pref={byId.get(t.id) ?? BLANK_REMINDER(t.id)} />
          </div>
        ))}
      </div>
    </section>
  )
}
