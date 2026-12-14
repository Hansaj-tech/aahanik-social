'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { UserAvatar } from '@/components/user-avatar'
import type { LeaderboardView, LeaderRow } from '@/lib/dal/leaderboard'
import { cn } from '@/lib/utils'

type Mode = 'monthly' | 'lifetime'

const first = (r: LeaderRow) => (r.isMe ? 'You' : r.displayName.split(' ')[0])
const pts = (n: number) => n.toLocaleString('en-IN')

/** One podium place. Columns sit in 2-1-3 order; 1st is taller and the only accent. */
function Place({ r, place, delay }: { r: LeaderRow | undefined; place: 1 | 2 | 3; delay: number }) {
  if (!r) return <div aria-hidden />
  const top = place === 1
  return (
    <Link href={`/u/${r.username}`} className="flex min-w-0 flex-col items-center">
      <UserAvatar
        name={r.displayName}
        src={r.avatarUrl}
        className={cn('ring-4', top ? 'h-16 w-16 ring-kesar/20' : 'h-12 w-12 ring-white')}
      />
      <span className="mt-2 w-full truncate text-center text-body font-medium">{first(r)}</span>
      <span className="text-caption tabular-nums text-muted-foreground">{pts(r.points)}</span>
      <span
        className={cn(
          'podium-rise mt-2 flex w-full justify-center rounded-t-[18px] pt-3',
          top ? 'h-28 bg-kesar text-white' : 'bg-white text-ink ring-1 ring-hairline',
          place === 2 ? 'h-20' : place === 3 && 'h-16',
        )}
        style={{ animationDelay: `${delay}ms` }}
      >
        <span className="font-display text-title">{place}</span>
      </span>
    </Link>
  )
}

function Row({ r }: { r: LeaderRow }) {
  return (
    <li>
      <Link
        href={`/u/${r.username}`}
        className={cn(
          'flex items-center gap-3 rounded-[18px] bg-white px-3 py-2.5 shadow-[0_1px_2px_rgba(31,25,21,0.05)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.98]',
          r.isMe && 'ring-2 ring-ink',
        )}
      >
        <span className="w-6 shrink-0 text-center font-display text-subhead tabular-nums text-muted-foreground">{r.rank}</span>
        <UserAvatar name={r.displayName} src={r.avatarUrl} className="h-10 w-10" />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-body font-medium">{r.isMe ? `${r.displayName} (you)` : r.displayName}</span>
          <span className="block truncate text-caption text-muted-foreground">@{r.username}</span>
        </span>
        <span className="font-display text-subhead tabular-nums">{pts(r.points)}</span>
      </Link>
    </li>
  )
}

export function Leaderboard({ data, kshetraChoices, month }: { data: LeaderboardView; kshetraChoices: string[]; month: string }) {
  const router = useRouter()
  const [mode, setMode] = useState<Mode>('monthly')
  const view = data[mode]
  const [p1, p2, p3] = view.top
  const rest = view.top.slice(3)

  return (
    <section aria-label="Leaderboard" className="flex flex-col gap-3">
      <div className="flex items-center gap-2">
        <p className="mr-auto text-caption text-muted-foreground">
          {data.kshetra} · {mode === 'monthly' ? month : 'All time'} · Rajipo
        </p>
        {kshetraChoices.length > 1 && (
          <Select value={data.kshetra} onValueChange={(k) => router.push(`/feed?tab=leaderboard&lb=${encodeURIComponent(k)}`, { scroll: false })}>
            <SelectTrigger aria-label="Kshetra" className="h-8 w-auto gap-1 rounded-full border-0 bg-white shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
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
        <div role="radiogroup" aria-label="Period" className="flex rounded-full bg-white p-0.5 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          {(['monthly', 'lifetime'] as const).map((m) => (
            <button
              key={m}
              role="radio"
              aria-checked={mode === m}
              onClick={() => setMode(m)}
              className={cn(
                'h-7 rounded-full px-3 text-caption font-medium transition-[background-color,color] duration-150',
                mode === m ? 'bg-ink text-white' : 'text-muted-foreground',
              )}
            >
              {m === 'monthly' ? 'Month' : 'All time'}
            </button>
          ))}
        </div>
      </div>

      {view.top.length === 0 ? (
        <div className="rounded-[24px] bg-white px-5 py-10 text-center shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
          <h2 className="text-heading">No Rajipo in {data.kshetra} yet</h2>
          <p className="mx-auto mt-2 max-w-[36ch] text-body text-muted-foreground">Tick a task on the Aahanik tab to start the board.</p>
        </div>
      ) : (
        <>
          <div className="mt-2 grid grid-cols-3 items-end gap-2 px-2">
            <Place r={p2} place={2} delay={60} />
            <Place r={p1} place={1} delay={0} />
            <Place r={p3} place={3} delay={100} />
          </div>
          {(rest.length > 0 || view.me) && (
            <ol className="flex flex-col gap-2">
              {rest.map((r) => (
                <Row key={r.username} r={r} />
              ))}
              {view.me && (
                <>
                  <li aria-hidden className="text-center leading-none text-muted-foreground">
                    ⋯
                  </li>
                  <Row r={view.me} />
                </>
              )}
            </ol>
          )}
        </>
      )}
    </section>
  )
}
