import Link from 'next/link'
import { BookOpen } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getMyStats } from '@/lib/dal/users'
import { getSeasonConfig } from '@/lib/dal/chaturmas'
import { getChaturmasDayNumber } from '@/lib/chaturmas'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { SeasonProgress } from '@/components/chaturmas/season-progress'
import { TodayView } from '@/components/today-view'

export default async function TodayPage() {
  const me = await requireUserPage()
  const [stats, chaturmas] = await Promise.all([getMyStats(toActor(me)), getSeasonConfig()])
  const chaturmasDay = chaturmas ? getChaturmasDayNumber(new Date(), chaturmas) : null

  return (
    <>
      <h1 className="text-2xl font-bold text-foreground">Jai Swaminarayan, {me.displayName.split(' ')[0]}! 🙏</h1>
      <p className="mb-6 mt-1 text-muted-foreground">Complete your daily Aahanik and earn Rajipo</p>

      {chaturmas && chaturmasDay && (
        <Card className="mb-6 border-primary/20">
          <CardContent className="flex flex-col gap-4 py-5 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex-1">
              <SeasonProgress currentDay={chaturmasDay} totalDays={chaturmas.totalDays} label="Chaturmas Vanchan Niyam" />
            </div>
            <Button asChild className="gap-2">
              <Link href="/chaturmas">
                <BookOpen className="h-4 w-4" />
                Continue Reading
              </Link>
            </Button>
          </CardContent>
        </Card>
      )}

      <TodayView rajipo={stats.rajipo} streak={stats.streak} />
    </>
  )
}
