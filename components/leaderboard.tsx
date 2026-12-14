'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Flame } from 'lucide-react'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { UserAvatar } from '@/components/user-avatar'
import type { LeaderboardView, LeaderRow } from '@/lib/dal/leaderboard'
import { cn } from '@/lib/utils'

function Row({ r }: { r: LeaderRow }) {
  return (
    <li className={cn('flex items-center gap-3 rounded-2xl px-2 py-2', r.isMe && 'bg-genda-soft')}>
      <span
        className={cn(
          'flex h-8 w-8 shrink-0 items-center justify-center rounded-full font-display text-[15px] font-extrabold tabular-nums',
          r.rank === 1 ? 'bg-[#d4a20b] text-white' : r.rank === 2 ? 'bg-[#8a96a8] text-white' : r.rank === 3 ? 'bg-[#b06a1f] text-white' : 'text-muted-foreground',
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
                <Flame className="h-3 w-3 fill-genda text-genda" />
                {r.streak}
              </span>
            )}
          </span>
        </span>
      </Link>
      <span className="text-right">
        <strong className="block font-extrabold tabular-nums">{r.points.toLocaleString('en-IN')}</strong>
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
    <section aria-label="Leaderboard" className="mx-4 mb-6 mt-2 rounded-3xl border-2 border-b-[5px] border-stone p-3">
      <div className="flex flex-wrap items-center gap-2 px-1 pt-1">
        <h2 className="mr-auto text-[22px] font-extrabold">{data.kshetra} leaderboard</h2>
        {kshetraChoices.length > 1 && (
          <Select value={data.kshetra} onValueChange={(k) => router.push(`/?lb=${encodeURIComponent(k)}`, { scroll: false })}>
            <SelectTrigger aria-label="Kshetra" className="h-9 w-auto gap-1 rounded-full border-stone text-[14px]">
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
        <div role="tablist" className="flex rounded-full bg-muted p-1">
          {(['monthly', 'lifetime'] as const).map((m) => (
            <button
              key={m}
              role="tab"
              aria-selected={mode === m}
              onClick={() => setMode(m)}
              className={cn('h-8 rounded-full px-3 text-[14px] font-medium', mode === m ? 'bg-white text-foreground shadow-sm' : 'text-muted-foreground')}
            >
              {m === 'monthly' ? 'This month' : 'All time'}
            </button>
          ))}
        </div>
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
