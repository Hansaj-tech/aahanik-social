import { BackLink } from '@/components/back-link'
import { MedalCase } from '@/components/medals/medal-case'
import { requireUserPage } from '@/lib/dal/session'
import { getMedalStats } from '@/lib/dal/medals'
import { earnedMedals, MEDALS } from '@/lib/medals'

/** All of your own medals. Home and your profile show one row of them. */
export default async function MedalsPage() {
  const me = await requireUserPage()
  const stats = await getMedalStats(me)
  return (
    <>
      <div className="px-4 pb-6 pt-3">
        <div className="flex items-center">
          <BackLink fallback={`/u/${me.username}`} iconOnly />
          <h1 className="flex-1 text-display font-display">Medals</h1>
          <span className="text-caption font-medium tabular-nums text-muted-foreground">
            {earnedMedals(stats).length} of {MEDALS.length}
          </span>
        </div>
        <div className="mt-4">
          <MedalCase stats={stats} />
        </div>
      </div>
    </>
  )
}
