import { requireUserPage, toActor } from '@/lib/dal/session'
import { getLeaderboard } from '@/lib/dal/leaderboard'
import { activeDateFor, memberKshetras } from '@/lib/policy'
import { KSHETRAS } from '@/lib/constants'
import { Leaderboard } from '@/components/leaderboard'

export default async function LeaderboardPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const me = await requireUserPage()
  const actor = toActor(me)
  const { k } = await searchParams
  const mod = memberKshetras(actor)
  const choices = [me.kshetra, ...(mod === null ? KSHETRAS : mod)].filter((x, i, a) => a.indexOf(x) === i)
  const date = activeDateFor(me.timezone)
  const data = await getLeaderboard(actor, k && choices.includes(k) ? k : me.kshetra, `${date.slice(0, 7)}-01`)
  const month = new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { month: 'long' })
  return <Leaderboard data={data} kshetraChoices={choices} month={month} />
}
