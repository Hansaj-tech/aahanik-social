'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { PenLine } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { GunCard } from '@/components/gun-card'
import { loadFeedAction } from '@/app/actions/guns'
import { KSHETRAS, type FeedRange, type FeedSort, type Kshetra } from '@/lib/constants'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const SORTS: { id: FeedSort; label: string }[] = [
  { id: 'hot', label: 'Hot' },
  { id: 'new', label: 'New' },
  { id: 'top', label: 'Top' },
]
const RANGES: { id: FeedRange; label: string }[] = [
  { id: 'day', label: 'Today' },
  { id: 'week', label: 'This week' },
  { id: 'month', label: 'This month' },
  { id: 'all', label: 'All time' },
]

interface FeedProps {
  sort: FeedSort
  range: FeedRange
  kshetra: string | null
  initial: GunView[]
  initialHasMore: boolean
  viewerUsername: string
}

export function Feed({ sort, range, kshetra, initial, initialHasMore, viewerUsername }: FeedProps) {
  const router = useRouter()
  const [items, setItems] = useState(initial)
  const [hasMore, setHasMore] = useState(initialHasMore)
  const [page, setPage] = useState(0)
  const [loading, startLoading] = useTransition()

  // Reset paging when the server sends a new first page (filters changed).
  const [key, setKey] = useState(`${sort}|${range}|${kshetra}`)
  const nextKey = `${sort}|${range}|${kshetra}`
  if (key !== nextKey) {
    setKey(nextKey)
    setItems(initial)
    setHasMore(initialHasMore)
    setPage(0)
  }

  const navigate = (patch: Partial<{ sort: FeedSort; range: FeedRange; k: string | null }>) => {
    const params = new URLSearchParams()
    const s = patch.sort ?? sort
    const r = patch.range ?? range
    const k = patch.k !== undefined ? patch.k : kshetra
    if (s !== 'hot') params.set('sort', s)
    if (s === 'top' && r !== 'week') params.set('range', r)
    if (k) params.set('k', k)
    const qs = params.toString()
    router.push(qs ? `/feed?${qs}` : '/feed', { scroll: false })
  }

  const loadMore = () =>
    startLoading(async () => {
      const res = await loadFeedAction({ sort, range, kshetra: kshetra as Kshetra | null, page: page + 1 })
      if (res.ok) {
        setItems((prev) => [...prev, ...res.data.items.filter((g) => !prev.some((p) => p.id === g.id))])
        setHasMore(res.data.hasMore)
        setPage((p) => p + 1)
      }
    })

  return (
    <section aria-label="Gun feed">
      <div className="sticky top-14 z-30 flex items-center gap-2 border-b border-stone bg-white px-4">
        <div role="tablist" aria-label="Sort" className="flex">
          {SORTS.map((s) => (
            <button
              key={s.id}
              role="tab"
              aria-selected={sort === s.id}
              onClick={() => navigate({ sort: s.id })}
              className={cn(
                'relative h-12 px-3 font-display text-[17px] font-semibold transition-colors',
                sort === s.id ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {s.label}
              {sort === s.id && <span className="absolute inset-x-3 bottom-0 h-[3px] rounded-t bg-kesar" />}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-2">
          {sort === 'top' && (
            <Select value={range} onValueChange={(v) => navigate({ range: v as FeedRange })}>
              <SelectTrigger aria-label="Time range" className="h-9 w-auto gap-1 rounded-full border-stone text-[14px]">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RANGES.map((r) => (
                  <SelectItem key={r.id} value={r.id}>
                    {r.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          )}
          <Select value={kshetra ?? 'all'} onValueChange={(v) => navigate({ k: v === 'all' ? null : v })}>
            <SelectTrigger aria-label="Kshetra" className="h-9 w-auto gap-1 rounded-full border-stone text-[14px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Kshetras</SelectItem>
              {KSHETRAS.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>

      {items.length === 0 ? (
        <div className="px-4 py-14">
          <h2 className="text-[26px] font-extrabold">
            {sort === 'top' && range !== 'all'
              ? `No Guns ${{ day: 'today', week: 'this week', month: 'this month' }[range]}${kshetra ? ` in ${kshetra}` : ''} yet`
              : `No Guns${kshetra ? ` in ${kshetra}` : ''} yet`}
          </h2>
          <p className="mt-2 max-w-[46ch] text-muted-foreground">
            Noticed a friend doing seva quietly, or staying patient when it was hard? Write it down so others can see it too.
          </p>
          <Button asChild className="mt-5 h-11 gap-2 rounded-full px-5 text-[15px]">
            <Link href="/gun/new">
              <PenLine className="h-4 w-4" />
              Write a Gun
            </Link>
          </Button>
        </div>
      ) : (
        items.map((g) => <GunCard key={g.id} gun={g} viewerUsername={viewerUsername} />)
      )}

      {hasMore && (
        <div className="px-4 py-6">
          <Button variant="outline" onClick={loadMore} disabled={loading} className="h-11 w-full rounded-full border-stone">
            {loading ? 'Loading…' : 'Show more Guns'}
          </Button>
        </div>
      )}
    </section>
  )
}
