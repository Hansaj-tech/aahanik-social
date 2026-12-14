import Link from 'next/link'
import { BookOpen, ChevronRight } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTracker } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { getSeasonConfig } from '@/lib/dal/chaturmas'
import { getChaturmasDayNumber } from '@/lib/chaturmas'
import { TodayView } from '@/components/today-view'

export default async function HomePage() {
  const me = await requireUserPage()
  const actor = toActor(me)
  const [tracker, config, chaturmas] = await Promise.all([getTracker(actor), getConfig(), getSeasonConfig()])

  const chaturmasDay = chaturmas ? getChaturmasDayNumber(new Date(), chaturmas) : null

  return (
    <>
      <TodayView
        firstName={me.displayName.split(' ')[0]}
        initial={tracker}
        config={config}
        isStaff={me.role !== 'member'}
      />
      {chaturmas && chaturmasDay && (
        <Link href="/chaturmas" className="mx-4 mb-8 flex items-center gap-3 rounded-[24px] bg-white px-4 py-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <BookOpen className="h-5 w-5 text-kesar" />
          <span className="flex-1">
            <span className="block font-display text-subhead leading-tight">Chaturmas reading</span>
            <span className="text-caption text-muted-foreground">
              Day {chaturmasDay} of {chaturmas.totalDays}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      )}
    </>
  )
}
