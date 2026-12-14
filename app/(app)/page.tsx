import Link from 'next/link'
import { BookOpen, ChevronRight } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getMyStats } from '@/lib/dal/users'
import { getSeasonConfig } from '@/lib/dal/chaturmas'
import { getChaturmasDayNumber } from '@/lib/chaturmas'
import { TodayView } from '@/components/today-view'

export default async function TodayPage() {
  const me = await requireUserPage()
  const [stats, chaturmas] = await Promise.all([getMyStats(toActor(me)), getSeasonConfig()])
  const chaturmasDay = chaturmas ? getChaturmasDayNumber(new Date(), chaturmas) : null

  return (
    <>
      <TodayView firstName={me.displayName.split(' ')[0]} rajipo={stats.rajipo} streak={stats.streak} />
      {chaturmas && chaturmasDay && (
        <Link href="/chaturmas" className="flex items-center gap-3 border-t border-stone px-4 py-4 hover:bg-muted/60">
          <BookOpen className="h-5 w-5 text-kesar" />
          <span className="flex-1">
            <span className="block font-display text-[18px] font-extrabold leading-tight">Chaturmas reading</span>
            <span className="text-[14px] text-muted-foreground">
              Day {chaturmasDay} of {chaturmas.totalDays}
            </span>
          </span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </Link>
      )}
    </>
  )
}
