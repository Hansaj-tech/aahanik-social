'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Flame } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { UserAvatar } from '@/components/user-avatar'
import type { LeaderboardView, LeaderRow } from '@/lib/dal/leaderboard'
import { cn } from '@/lib/utils'

function Row({ r }: { r: LeaderRow }) {
  return (
    <li className={cn('flex items-center gap-3 rounded-xl px-2 py-2', r.isMe && 'bg-surface')}>
      <span
        className={cn(
          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full font-display text-[14px] font-extrabold tabular-nums',
          r.rank === 1 ? 'bg-gradient-to-b from-[#ff9a5c] to-kesar text-white' : r.rank <= 3 ? 'bg-ink text-white' : 'text-muted-foreground',
        )}
      >
        {r.rank}
      </span>
      <Link href={`/u/${r.username}`} className="flex min-w-0 flex-1 items-center gap-3">
        <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-9 w-9" />
        <span className="min-w-0">
          <span className="block truncate font-medium">{r.isMe ? `${r.displayName} (you)` : r.displayName}</span>
          <span className="flex items-center gap-2 text-[13px] text-muted-foreground">
            <span>{r.tasks} tasks</span>
            {r.streak > 0 && (
              <span className="inline-flex items-center gap-0.5">
                <Flame className="h-3 w-3" />
                {r.streak}
              </span>
            )}
          </span>
        </span>
      </Link>
      <span className="text-right">
        <span className="block font-semibold tabular-nums">{r.points.toLocaleString('en-IN')}</span>
        <span className="text-[12px] text-muted-foreground">Rajipo</span>
      </span>
    </li>
  )
}

export function Leaderboard({ data, kshetraChoices }: { data: LeaderboardView; kshetraChoices: string[] }) {
  const router = useRouter()
  const [mode, setMode] = useState<'monthly' | 'lifetime'>('monthly')
  const view = data[mode]

  return (
    <section aria-label="Leaderboard" className="mx-4 mb-8 rounded-2xl bg-white p-3 shadow-[0_1px_2px_rgba(31,25,21,0.06),0_8px_24px_-16px_rgba(31,25,21,0.18)] ring-1 ring-hairline">
      <div className="flex flex-wrap items-center gap-2 px-1 pt-1">
        <h2 className="mr-auto text-[20px] font-extrabold">{data.kshetra} leaderboard</h2>
        {kshetraChoices.length > 1 && (
          <Select value={data.kshetra} onValueChange={(k) => router.push(`/?lb=${encodeURIComponent(k)}`, { scroll: false })}>
            <SelectTrigger aria-label="Kshetra" className="h-9 w-auto gap-1 rounded-full border-hairline text-[14px]">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {kshetraChoices.map((k) => (
                <SelectItem key={k} value={k}>
                  {k}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        <Tabs value={mode} onValueChange={(v) => setMode(v as 'monthly' | 'lifetime')}>
          <TabsList className="h-9 rounded-full">
            <TabsTrigger value="monthly" className="rounded-full px-3 text-[13px]">This month</TabsTrigger>
            <TabsTrigger value="lifetime" className="rounded-full px-3 text-[13px]">All time</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>
      {view.top.length === 0 ? (
        <p className="px-2 py-6 text-muted-foreground">No one in {data.kshetra} has earned Rajipo yet. Tick a task to start the board.</p>
      ) : (
        <ol className="mt-2">
          {view.top.map((r) => (
            <Row key={r.username} r={r} />
          ))}
          {view.me && (
            <>
              <li aria-hidden className="text-center text-muted-foreground">⋯</li>
              <Row r={view.me} />
            </>
          )}
        </ol>
      )}
    </section>
  )
}
