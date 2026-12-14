'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Button } from '@/components/ui/button'
import { GunCard } from '@/components/gun-card'
import { loadFeedAction } from '@/app/actions/guns'
import type { Kshetra } from '@/lib/constants'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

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

  const scopes = [
    { id: null, label: 'Everyone' },
    { id: myKshetra, label: myKshetra },
  ]

  return (
    <section aria-label="Posts" className="flex flex-col gap-3">
      <div role="radiogroup" aria-label="Whose posts" className="flex gap-2">
        {scopes.map((s) => {
          const on = kshetra === s.id
          return (
            <button
              key={s.label}
              role="radio"
              aria-checked={on}
              onClick={() => router.push(s.id ? `/feed?k=${s.id}` : '/feed', { scroll: false })}
              className={cn(
                'h-8 rounded-full px-3.5 text-caption font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]',
                on ? 'bg-ink text-white' : 'bg-white text-muted-foreground shadow-[0_1px_2px_rgba(31,25,21,0.05)]',
              )}
            >
              {s.label}
            </button>
          )
        })}
      </div>

      {notice}

      {items.length === 0 ? (
        <div className="rounded-[24px] bg-white px-5 py-10 text-center shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <h2 className="text-heading font-display">No ગુણ{kshetra ? ` in ${kshetra}` : ''} yet</h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-body text-muted-foreground">
            Seen a friend doing seva quietly, or staying patient when it was hard? Write it down so others can see it too.
          </p>
        </div>
      ) : (
        items.map((g) => <GunCard key={g.id} gun={g} viewerUsername={viewerUsername} />)
      )}

      {hasMore && (
        <div ref={sentinel} className="pt-2">
          <Button variant="ghost" onClick={loadMore} disabled={loading} className="h-11 w-full rounded-full text-muted-foreground">
            {loading ? 'Loading…' : 'Show more'}
          </Button>
        </div>
      )}
    </section>
  )
}
