import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const [tracker, config] = await Promise.all([getTracker(toActor(me), me.timezone), getConfig()])
  return <TodayView initial={tracker} config={config} />
}
