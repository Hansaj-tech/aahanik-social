import Link from 'next/link'
import { PenLine } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getFeed } from '@/lib/dal/guns'
import { listForUser } from '@/lib/dal/announcements'
import { getLeaderboard } from '@/lib/dal/leaderboard'
import { activeDate } from '@/lib/dal/tracker'
import { moderatedKshetras } from '@/lib/policy'
import { KSHETRAS } from '@/lib/constants'
import { Feed } from '@/components/feed'
import { Leaderboard } from '@/components/leaderboard'
import { AnnouncementBanner } from '@/components/announcement-banner'
import { cn } from '@/lib/utils'

type Search = Promise<{ tab?: string; k?: string; lb?: string }>

export default async function FeedPage({ searchParams }: { searchParams: Search }) {
  const me = await requireUserPage()
  const actor = toActor(me)
  const sp = await searchParams
  const tab = sp.tab === 'leaderboard' ? 'leaderboard' : 'posts'

  return (
    <div className="flex flex-col gap-4 px-4 pb-8 pt-5">
      <div className="flex items-center justify-between gap-3">
        <h1 className="text-title">Feed</h1>
        <Link
          href="/gun/new"
          className="inline-flex h-10 items-center gap-2 rounded-full bg-ink px-4 text-body font-medium text-white transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97]"
        >
          <PenLine className="h-4 w-4" />
          Write
        </Link>
      </div>

      <nav aria-label="Feed sections" className="grid grid-cols-2 rounded-full bg-white p-1 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
        {(['posts', 'leaderboard'] as const).map((t) => (
          <Link
            key={t}
            href={t === 'posts' ? '/feed' : '/feed?tab=leaderboard'}
            scroll={false}
            aria-current={tab === t ? 'page' : undefined}
            className={cn(
              'flex h-9 items-center justify-center rounded-full text-body font-medium transition-[background-color,color] duration-150',
              tab === t ? 'bg-ink text-white' : 'text-muted-foreground',
            )}
          >
            {t === 'posts' ? 'Posts' : 'Leaderboard'}
          </Link>
        ))}
      </nav>

      {tab === 'posts' ? <Posts me={me} actor={actor} k={sp.k} /> : <Board me={me} actor={actor} lb={sp.lb} />}
    </div>
  )
}

type Me = Awaited<ReturnType<typeof requireUserPage>>
type Actor = ReturnType<typeof toActor>

async function Posts({ me, actor, k }: { me: Me; actor: Actor; k?: string }) {
  const kshetra = k === me.kshetra ? me.kshetra : null
  const [{ items, hasMore }, announcements] = await Promise.all([
    getFeed(actor, { sort: 'new', range: 'all', kshetra, page: 0 }),
    listForUser(actor),
  ])
  return (
    <Feed
      kshetra={kshetra}
      myKshetra={me.kshetra}
      viewerUsername={me.username}
      initial={items}
      initialHasMore={hasMore}
      notice={<AnnouncementBanner announcements={announcements} />}
    />
  )
}

async function Board({ me, actor, lb }: { me: Me; actor: Actor; lb?: string }) {
  const mod = moderatedKshetras(actor)
  const choices = [me.kshetra, ...(mod === null ? KSHETRAS : mod)].filter((k, i, a) => a.indexOf(k) === i)
  const date = await activeDate(actor)
  const data = await getLeaderboard(actor, lb && choices.includes(lb) ? lb : me.kshetra, `${date.slice(0, 7)}-01`)
  const month = new Date(`${date}T12:00:00`).toLocaleDateString('en-IN', { month: 'long' })
  return <Leaderboard data={data} kshetraChoices={choices} month={month} />
}
