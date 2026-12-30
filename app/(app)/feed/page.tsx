import { requireUserPage, toActor } from '@/lib/dal/session'
import { getFeed } from '@/lib/dal/guns'
import { listForUser } from '@/lib/dal/announcements'
import { getConfig } from '@/lib/dal/config'
import { Feed } from '@/components/feed'
import { AnnouncementBanner } from '@/components/announcement-banner'
import { WriteButton } from '@/components/write-button'
import { hashtag as hashtagSchema } from '@/app/actions/schemas'

type Search = Promise<{ k?: string; tag?: string }>

export default async function FeedPage({ searchParams }: { searchParams: Search }) {
  const me = await requireUserPage()
  const actor = toActor(me)
  const sp = await searchParams

  return (
    <div className="flex flex-col gap-4 px-4 pb-24 pt-6">
      <WriteButton />

      <Posts me={me} actor={actor} k={sp.k} tag={sp.tag} />
    </div>
  )
}

type Me = Awaited<ReturnType<typeof requireUserPage>>
type Actor = ReturnType<typeof toActor>

async function Posts({ me, actor, k, tag }: { me: Me; actor: Actor; k?: string; tag?: string }) {
  const kshetra = k === me.kshetra ? me.kshetra : null
  const parsedTag = tag ? hashtagSchema.safeParse(tag) : null
  const hashtag = parsedTag?.success ? parsedTag.data : null
  const [{ items, hasMore }, announcements, config] = await Promise.all([
    getFeed(actor, { sort: 'new', range: 'all', kshetra, hashtag, page: 0 }),
    listForUser(actor),
    getConfig(),
  ])
  const unseen = announcements.filter((a) => !a.seen)
  return (
    <Feed
      kshetra={kshetra}
      myKshetra={me.kshetra}
      viewerUsername={me.username}
      initial={items}
      initialHasMore={hasMore}
      hashtag={hashtag}
      hashtags={config.gunHashtags ?? []}
      unseenCount={unseen.length}
      notice={<AnnouncementBanner announcements={unseen} />}
    />
  )
}
