import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { listReminders } from '@/lib/dal/push'
import { getYearInAahanik } from '@/lib/dal/year-in-aahanik'
import { currentMotivation } from '@/lib/motivation'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const actor = toActor(me)
  const [tracker, config, reminders] = await Promise.all([getTracker(actor, me.timezone, me), getConfig(), listReminders(actor)])
  // Computed here (not in the client component) so it's stable between server render and hydration.
  const quote = currentMotivation(config)

  // Birthday "Year in Aahanik": once a year, the day it's their birthday, and only once —
  // same month-day comparison lib/dal/users.ts's getBirthdaysToday already uses.
  const now = new Date()
  const isBirthdayToday = me.birthMonthDay === now.toISOString().slice(5, 10)
  const year = now.getUTCFullYear()
  const yearInAahanik = isBirthdayToday && me.lastCelebratedBirthdayYear !== year ? await getYearInAahanik(actor, me, config.achievementStages ?? [], year) : null

  return (
    <TodayView
      initial={tracker}
      config={config}
      quote={quote}
      reminders={reminders}
      showLogsNotice={!me.sawLogsNotice}
      lastCelebratedBadgeIndex={me.lastCelebratedBadgeIndex ?? -1}
      yearInAahanik={yearInAahanik}
      firstName={me.displayName.split(' ')[0]}
      username={me.username}
      ticksKey={`aahanik-ticks-${me.uid}`}
    />
  )
}
