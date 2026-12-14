import { requireUserPage, toActor } from '@/lib/dal/session'
import { getFeed } from '@/lib/dal/guns'
import { listForUser } from '@/lib/dal/announcements'
import { Feed } from '@/components/feed'
import { AnnouncementBanner } from '@/components/announcement-banner'

export default async function FeedPage({ searchParams }: { searchParams: Promise<{ k?: string }> }) {
  const me = await requireUserPage()
  const { k } = await searchParams
  const kshetra = k === me.kshetra ? me.kshetra : null
  const actor = toActor(me)
  const [{ items, hasMore }, announcements] = await Promise.all([
    getFeed(actor, { sort: 'new', range: 'all', kshetra, page: 0 }),
    listForUser(actor),
  ])

  return (
    <>
      <Feed
        kshetra={kshetra}
        myKshetra={me.kshetra}
        me={{ displayName: me.displayName, avatarUrl: me.avatarUrl, username: me.username }}
        initial={items}
        initialHasMore={hasMore}
        notice={<AnnouncementBanner announcements={announcements} />}
      />
    </>
  )
}
