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

interface FeedProps {
  /** null = everyone; otherwise only posts about people in this Kshetra. */
  kshetra: string | null
  myKshetra: string
  viewerUsername: string
  initial: GunView[]
  initialHasMore: boolean
  /** Announcements, shown under the title. */
  notice?: React.ReactNode
}

/** Newest posts first. One quiet choice: everyone, or just your Kshetra. */
export function Feed({ kshetra, myKshetra, viewerUsername, initial, initialHasMore, notice }: FeedProps) {
  const router = useRouter()
  const [items, setItems] = useState(initial)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(0)
  const [loading, startLoading] = useTransition()
  const sentinel = useRef<HTMLDivElement>(null)

  // A new first page from the server (scope changed): start over.
  const [key, setKey] = useState(kshetra)
  if (key !== kshetra) {
    setKey(kshetra)
    setItems(initial)
    setHasMore(initialHasMore)
    setPage(0)
  }

  const loadMore = () => {
    if (loading || !hasMore) return
    startLoading(async () => {
      const res = await loadFeedAction({ sort: 'new', range: 'all', kshetra: kshetra as Kshetra | null, page: page + 1 })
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
        <h1 className="text-display">Feed</h1>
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
              onChange: (id) => router.push(id === 'all' ? '/feed' : `/feed?k=${id}`, { scroll: false }),
            },
          ]}
        />
      </header>

      {notice}

      {items.length === 0 ? (
        <div className="rounded-[24px] bg-white px-6 py-12 text-center shadow-card">
          <h2 className="text-heading font-display">No ગુણ{kshetra ? ` in ${kshetra}` : ''} yet</h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-body text-muted-foreground">
            Seen a friend doing seva quietly, or staying patient when it was hard? Write it down so others can see it too.
          </p>
          <Link href="/gun/new" className="mt-6 inline-flex h-11 items-center rounded-full bg-surface px-6 text-body font-medium text-ink">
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
