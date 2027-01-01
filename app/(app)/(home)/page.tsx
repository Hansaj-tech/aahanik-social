import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getGunCounts } from '@/lib/dal/medals'
import { getConfig } from '@/lib/dal/config'
import { listReminders } from '@/lib/dal/push'
import { getYearInAahanik } from '@/lib/dal/year-in-aahanik'
import { birthdaysOn } from '@/lib/birthday'
import { localDateFor } from '@/lib/policy'
import { currentMotivation } from '@/lib/motivation'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const actor = toActor(me)
  const [tracker, config, reminders, guns] = await Promise.all([getTracker(actor, me.timezone, me), getConfig(), listReminders(actor), getGunCounts(me.uid)])
  // Computed here (not in the client component) so it's stable between server render and hydration.
  const quote = currentMotivation(config)

  // On their birthday, until they have seen it.
  const today = localDateFor(me.timezone)
  const year = Number(today.slice(0, 4))
  const isBirthday = !!me.birthMonthDay && birthdaysOn(today).includes(me.birthMonthDay)
  const yearInAahanik = isBirthday && me.lastCelebratedBirthdayYear !== year ? await getYearInAahanik({ ...me, birthMonthDay: me.birthMonthDay! }, year) : null

  return (
    <TodayView
      initial={tracker}
      config={config}
      quote={quote}
      reminders={reminders}
      showLogsNotice={!me.sawLogsNotice}
      yearInAahanik={yearInAahanik}
      guns={guns}
      seenMedals={me.seenMedals ?? null}
      username={me.username}
      ticksKey={`aahanik-ticks-${me.uid}`}
    />
  )
}
