'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Button } from '@/components/base/buttons/button'
import { GunCard } from '@/components/gun-card'
import { loadFeedAction } from '@/app/actions/guns'
import type { Kshetra } from '@/lib/constants'
import type { GunView } from '@/lib/dal/guns'
import { FilterMenu } from '@/components/filter-menu'
import { Dropdown } from '@/components/base/dropdown/dropdown'
import { BellIcon, CakeIcon } from '@/components/icons'

interface FeedProps {
  /** null = everyone; otherwise only posts about people in this Kshetra. */
  kshetra: string | null
  myKshetra: string
  viewerUsername: string
  initial: GunView[]
  initialHasMore: boolean
  /** null = no hashtag filter; otherwise only posts tagged with it. */
  hashtag: string | null
  /** The admin's current preset list, for the filter menu — empty hides it. */
  hashtags: string[]
  /** Announcements, shown under the title. */
  notice?: React.ReactNode
  unseenCount?: number
}

/** Newest posts first. One quiet choice: everyone, or just your Kshetra. */
export function Feed({ kshetra, myKshetra, viewerUsername, initial, initialHasMore, hashtag, hashtags, notice, unseenCount = 0 }: FeedProps) {
  const router = useRouter()
  const [items, setItems] = useState(initial)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(0)
  const [loading, startLoading] = useTransition()
  const sentinel = useRef<HTMLDivElement>(null)

  // A new first page from the server (scope changed): start over.
  const [key, setKey] = useState(`${kshetra}|${hashtag}`)
  if (key !== `${kshetra}|${hashtag}`) {
    setKey(`${kshetra}|${hashtag}`)
    setItems(initial)
    setHasMore(initialHasMore)
    setPage(0)
  }

  const goTo = (next: { kshetra?: string | null; hashtag?: string | null }) => {
    const k = next.kshetra !== undefined ? next.kshetra : kshetra
    const tag = next.hashtag !== undefined ? next.hashtag : hashtag
    const params = new URLSearchParams()
    if (k) params.set('k', k)
    if (tag) params.set('tag', tag)
    const qs = params.toString()
    router.push(qs ? `/feed?${qs}` : '/feed', { scroll: false })
  }

  const loadMore = () => {
    if (loading || !hasMore) return
    startLoading(async () => {
      const res = await loadFeedAction({ sort: 'new', range: 'all', kshetra: kshetra as Kshetra | null, hashtag, page: page + 1 })
      if (res.ok) {
        setItems((prev) => [...prev, ...res.data.items.filter((g) => !prev.some((p) => p.id === g.id))])
        setHasMore(res.data.hasMore)
        setPage((p) => p + 1)
      }
    })
  }

  // Load the next page before the reader reaches the end.
  const loadRef = useRef(loadMore)
  loadRef.current = loadMore
  useEffect(() => {
    const el = sentinel.current
    if (!el || !hasMore) return
    const io = new IntersectionObserver((e) => e[0].isIntersecting && loadRef.current(), { rootMargin: '600px 0px' })
    io.observe(el)
    return () => io.disconnect()
  }, [hasMore, items.length])

  return (
    <section aria-label="Posts" className="flex flex-col gap-3">
      <header className="flex items-center justify-between gap-3">
        <h1 className="text-display text-orange-900 dark:text-ink">Feed</h1>
        <div className="flex items-center gap-1">
          <Link
            href="/birthdays"
            aria-label="Birthdays today"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-orange-900 hover:bg-orange-50 dark:text-ink dark:hover:bg-muted"
          >
            <CakeIcon className="h-5 w-5" />
          </Link>
          <Link
            href="/notifications"
            aria-label={unseenCount > 0 ? `Notifications, ${unseenCount} unread` : 'Notifications'}
            className="relative flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-orange-900 hover:bg-orange-50 dark:text-ink dark:hover:bg-muted"
          >
            <BellIcon className="h-5 w-5" />
            {unseenCount > 0 && (
              // Attention red, not the brand accent — same role as the header avatar's dot.
              <span className="absolute right-1.5 top-1.5 h-2 w-2 rounded-full border-2 border-white bg-red-500 dark:border-background" aria-hidden />
            )}
          </Link>
          <FilterMenu
            label={kshetra ?? 'Everyone'}
            sections={[
              {
                title: 'Posts from',
                value: kshetra ?? 'all',
                options: [
                  { id: 'all', label: 'Everyone' },
                  { id: myKshetra, label: `My Kshetra (${myKshetra})` },
                ],
                onChange: (id) => goTo({ kshetra: id === 'all' ? null : id }),
              },
            ]}
          />
          {hashtags.length > 0 && (
            <Dropdown.Root>
              <Dropdown.DotsButton aria-label="Filter by hashtag" className="h-10 w-10 shrink-0 rounded-full text-orange-900 hover:bg-orange-50 dark:text-ink dark:hover:bg-muted" />
              <Dropdown.Popover placement="bottom end" className="w-48">
                <Dropdown.Menu
                  aria-label="Filter by hashtag"
                  selectionMode="single"
                  disallowEmptySelection
                  selectedKeys={[hashtag ?? 'all']}
                  onSelectionChange={(keys) => goTo({ hashtag: String([...keys][0]) === 'all' ? null : String([...keys][0]) })}
                >
                  <Dropdown.Item id="all" label="All posts" />
                  {hashtags.map((h) => (
                    <Dropdown.Item key={h} id={h} label={`#${h}`} />
                  ))}
                </Dropdown.Menu>
              </Dropdown.Popover>
            </Dropdown.Root>
          )}
        </div>
      </header>

      {notice}

      {items.length === 0 ? (
        <div className="rounded-3xl border border-orange-100 bg-white px-6 py-12 text-center shadow-card dark:border-hairline dark:bg-background">
          <h2 className="text-heading font-display text-orange-900 dark:text-ink">
            No ગુણ{hashtag ? ` tagged #${hashtag}` : kshetra ? ` in ${kshetra}` : ''} yet
          </h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-body text-muted-foreground">
            Seen a friend doing seva quietly, or staying patient when it was hard? Write it down so others can see it too.
          </p>
          <Link href="/gun/new" className="mt-6 inline-flex h-11 items-center rounded-full bg-orange-500 px-6 text-body font-medium text-white dark:bg-genda">
            Write the first ગુણ
          </Link>
        </div>
      ) : (
        items.map((g) => <GunCard key={g.id} gun={g} viewerUsername={viewerUsername} />)
      )}

      {hasMore && (
        <div ref={sentinel} className="pt-2">
          <Button color="tertiary" onPress={loadMore} isDisabled={loading} className="h-11 w-full rounded-full text-muted-foreground">
            {loading ? 'Loading…' : 'Show more'}</Button>
        </div>
      )}
    </section>
  )
}
