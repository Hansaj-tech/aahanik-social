'use client'

import { useState, useTransition } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Flame, Sparkles, TrendingUp } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { GunCard } from '@/components/gun-card'
import { loadFeedAction } from '@/app/actions/guns'
import { KSHETRAS, type FeedRange, type FeedSort, type Kshetra } from '@/lib/constants'
import type { GunView } from '@/lib/dal/guns'
import { cn } from '@/lib/utils'

const SORTS: { id: FeedSort; label: string; icon: typeof Flame }[] = [
  { id: 'hot', label: 'Hot', icon: Flame },
  { id: 'new', label: 'New', icon: Sparkles },
  { id: 'top', label: 'Top', icon: TrendingUp },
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

  // Reset local paging when the server sends a new first page (filters changed).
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
    router.push(qs ? `/?${qs}` : '/', { scroll: false })
  }

  const loadMore = () => {
    startLoading(async () => {
      const res = await loadFeedAction({ sort, range, kshetra: kshetra as Kshetra | null, page: page + 1 })
      if (res.ok) {
        setItems((prev) => [...prev, ...res.data.items.filter((g) => !prev.some((p) => p.id === g.id))])
        setHasMore(res.data.hasMore)
        setPage((p) => p + 1)
      }
    })
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex rounded-full bg-muted p-1">
          {SORTS.map((s) => (
            <button
              key={s.id}
              onClick={() => navigate({ sort: s.id })}
              className={cn(
                'flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium transition-colors',
                sort === s.id ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <s.icon className="h-4 w-4" />
              {s.label}
            </button>
          ))}
        </div>
        {sort === 'top' && (
          <Select value={range} onValueChange={(v) => navigate({ range: v as FeedRange })}>
            <SelectTrigger className="h-9 w-[130px] rounded-full">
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
          <SelectTrigger className="ml-auto h-9 w-[130px] rounded-full">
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

      {items.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border p-10 text-center">
          <p className="font-medium text-foreground">No Guns here yet</p>
          <p className="mt-1 text-sm text-muted-foreground">Noticed something good in a friend? Be the first to share it.</p>
          <Button asChild className="mt-4">
            <Link href="/gun/new">Share a Gun</Link>
          </Button>
        </div>
      ) : (
        items.map((g) => <GunCard key={g.id} gun={g} viewerUsername={viewerUsername} />)
      )}

      {hasMore && (
        <Button variant="outline" onClick={loadMore} disabled={loading} className="self-center rounded-full">
          {loading ? 'Loading…' : 'Load more'}
        </Button>
      )}
    </div>
  )
}
