import { requireUserPage, toActor } from '@/lib/dal/session'
import { getFeed } from '@/lib/dal/guns'
import { listForUser } from '@/lib/dal/announcements'
import { feedQuery } from '@/app/actions/schemas'
import { Feed } from '@/components/feed'
import { AnnouncementBanner } from '@/components/announcement-banner'
import { TodayStrip } from '@/components/today-strip'

export default async function FeedPage({ searchParams }: { searchParams: Promise<Record<string, string | undefined>> }) {
  const me = await requireUserPage()
  const sp = await searchParams
  const q = feedQuery.parse({ sort: sp.sort, range: sp.range, kshetra: sp.k ?? null, page: 0 })
  const actor = toActor(me)
  const [{ items, hasMore }, announcements] = await Promise.all([getFeed(actor, q), listForUser(actor)])

  return (
    <>
      <TodayStrip />
      <AnnouncementBanner announcements={announcements} />
      <Feed
        sort={q.sort}
        range={q.range}
        kshetra={q.kshetra}
        initial={items}
        initialHasMore={hasMore}
        viewerUsername={me.username}
      />
    </>
  )
}
