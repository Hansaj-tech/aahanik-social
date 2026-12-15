import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { currentMotivation } from '@/lib/motivation'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const [tracker, config] = await Promise.all([getTracker(toActor(me), me.timezone), getConfig()])
  // Computed here (not in the client component) so it's stable between server render and hydration.
  const quote = currentMotivation(config)
  return <TodayView initial={tracker} config={config} quote={quote} showLogsNotice={!me.sawLogsNotice} showFirstTimeGuide={!me.sawFirstTimeGuide} />
}
