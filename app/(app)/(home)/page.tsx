import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { listReminders } from '@/lib/dal/push'
import { currentMotivation } from '@/lib/motivation'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const actor = toActor(me)
  const [tracker, config, reminders] = await Promise.all([getTracker(actor, me.timezone, me), getConfig(), listReminders(actor)])
  // Computed here (not in the client component) so it's stable between server render and hydration.
  const quote = currentMotivation(config)
  return (
    <TodayView
      initial={tracker}
      config={config}
      quote={quote}
      reminders={reminders}
      showLogsNotice={!me.sawLogsNotice}
      lastCelebratedBadgeIndex={me.lastCelebratedBadgeIndex ?? -1}
      firstName={me.displayName.split(' ')[0]}
      username={me.username}
      ticksKey={`aahanik-ticks-${me.uid}`}
    />
  )
}
