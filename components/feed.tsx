'use client'

import { useEffect, useRef, useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { GunCard } from '@/components/gun-card'
import { UserAvatar } from '@/components/user-avatar'
import { loadFeedAction } from '@/app/actions/guns'
import type { Kshetra } from '@/lib/constants'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

interface FeedProps {
  /** null = everyone; otherwise only Guns about people in this Kshetra. */
  kshetra: string | null
  myKshetra: string
  me: { displayName: string; avatarUrl: string | null; username: string }
  initial: GunView[]
  initialHasMore: boolean
  /** Announcements, shown under the title. */
  notice?: React.ReactNode
}

/** Newest Guns first. One quiet choice: everyone, or just your Kshetra. */
export function Feed({ kshetra, myKshetra, me, initial, initialHasMore, notice }: FeedProps) {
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
    <section aria-label="Gun feed" className="flex flex-col gap-3 px-4 pb-6 pt-4">
      <div className="flex items-end justify-between gap-3">
        <h1 className="text-[28px] font-extrabold leading-none">Gun</h1>
        <div role="radiogroup" aria-label="Whose Guns" className="flex rounded-full bg-white p-1 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          {scopes.map((s) => {
            const on = kshetra === s.id
            return (
              <button
                key={s.label}
                role="radio"
                aria-checked={on}
                onClick={() => router.push(s.id ? `/feed?k=${s.id}` : '/feed', { scroll: false })}
                className={cn(
                  'h-8 rounded-full px-3.5 text-[14px] font-medium transition-[background-color,color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.97]',
                  on ? 'bg-ink text-white' : 'text-muted-foreground',
                )}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </div>

      {notice}

      <Link
        href="/gun/new"
        className="flex items-center gap-3 rounded-[24px] bg-white p-3 pr-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.98]"
      >
        <UserAvatar name={me.displayName} src={me.avatarUrl} className="h-10 w-10" />
        <span className="min-w-0 flex-1 truncate text-[15px] text-muted-foreground">Write about a friend…</span>
        <span className="flex h-9 w-9 items-center justify-center rounded-full bg-ink text-white">
          <PenLine className="h-4 w-4" />
        </span>
      </Link>

      {items.length === 0 ? (
        <div className="rounded-[24px] bg-white px-5 py-10 text-center shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <h2 className="text-[22px] font-extrabold">No Guns{kshetra ? ` in ${kshetra}` : ''} yet</h2>
          <p className="mx-auto mt-2 max-w-[40ch] text-[15px] text-muted-foreground">
            Seen a friend doing seva quietly, or staying patient when it was hard? Write it down so others can see it too.
          </p>
        </div>
      ) : (
        items.map((g) => <GunCard key={g.id} gun={g} viewerUsername={me.username} />)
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
