'use client'

import { useEffect, useId, useState, useTransition } from 'react'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Search, StreakIcon, X } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { Bone } from '@/components/skeletons'
import { getMemberBreakdownAction, getMemberLogsAction, searchMembersAction } from '@/app/actions/admin'
import type { ActivityStat, DailyLogDay, LogMember } from '@/lib/dal/admin-logs'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

type Period = 'month' | 'lifetime'

function Bar({ a }: { a: ActivityStat }) {
  const pct = a.total > 0 ? Math.round((a.done / a.total) * 100) : 0
  return (
    <div className="py-2">
      <div className="flex items-center justify-between gap-2">
        <span className="min-w-0 truncate text-body">{a.name}</span>
        <span className="shrink-0 text-caption tabular-nums text-muted-foreground">
          {pct}% · {a.done}/{a.total}
        </span>
      </div>
      <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-surface">
        <div className="h-full rounded-full bg-brand-600 transition-[width] duration-300" style={{ width: `${pct}%` }} />
      </div>
    </div>
  )
}

function Breakdown({ username }: { username: string }) {
  const [period, setPeriod] = useState<Period>('month')
  const [data, setData] = useState<{ totalDays: number; main: ActivityStat[]; bonus: ActivityStat[] } | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    start(async () => {
      const res = await getMemberBreakdownAction(username, period)
      if (res.ok) setData(res.data)
      else toast.error(res.error)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, period])

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-body font-display">Activity breakdown</h3>
        <div className="flex rounded-full bg-hairline p-1">
          {(['month', 'lifetime'] as const).map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPeriod(p)}
              className={cn(
                'h-8 rounded-full px-3 text-caption font-medium transition-[background-color,color] duration-150',
                period === p ? 'bg-white text-ink shadow-sm' : 'text-ink-soft',
              )}
            >
              {p === 'month' ? 'This month' : 'Lifetime'}
            </button>
          ))}
        </div>
      </div>
      {pending || !data ? (
        <div className="flex flex-col gap-2">
          <Bone className="h-10 w-full" />
          <Bone className="h-10 w-full" />
          <Bone className="h-10 w-full" />
        </div>
      ) : data.totalDays === 0 ? (
        <p className="text-body text-muted-foreground">No activity logged {period === 'month' ? 'this month' : 'yet'}.</p>
      ) : (
        <>
          <div className="divide-y divide-hairline">{data.main.map((a) => <Bar key={a.id} a={a} />)}</div>
          {data.bonus.length > 0 && (
            <>
              <p className="mt-2 text-caption font-medium uppercase tracking-wide text-muted-foreground">Bonus Rajipo</p>
              <div className="divide-y divide-hairline">{data.bonus.map((a) => <Bar key={a.id} a={a} />)}</div>
            </>
          )}
        </>
      )}
    </div>
  )
}

export function MemberLogs() {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LogMember[]>([])
  const [searched, setSearched] = useState(false)
  const [member, setMember] = useState<LogMember | null>(null)
  const [days, setDays] = useState<DailyLogDay[] | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    if (member || query.trim().length < 1) {
      setResults([])
      setSearched(false)
      return
    }
    const t = setTimeout(async () => {
      const res = await searchMembersAction(query)
      if (res.ok) setResults(res.data)
      setSearched(true)
    }, 250)
    return () => clearTimeout(t)
  }, [query, member])

  const pick = (u: LogMember) => {
    setMember(u)
    setQuery('')
    setDays(null)
    start(async () => {
      const res = await getMemberLogsAction(u.username)
      if (res.ok) setDays(res.data?.days ?? [])
      else toast.error(res.error)
    })
  }

  return (
    <section className="overflow-hidden rounded-[24px] bg-white shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Member activity</h2>
        <p className="text-body text-muted-foreground">Search a member to see how often they do each task, and their last 30 days.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        {member ? (
          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border px-3 py-2">
            <UserAvatar name={member.displayName} src={member.avatarUrl} className="h-9 w-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium leading-tight">{member.displayName}</p>
              <p className="truncate text-caption text-muted-foreground">@{member.username}, {member.kshetra}</p>
            </div>
            <span className="inline-flex items-center gap-1 text-caption tabular-nums text-muted-foreground" title="Streak">
              <StreakIcon className={cn('h-3.5 w-3.5', member.streak ? 'text-genda' : 'text-zinc-300')} />
              {member.streak}
            </span>
            <span className="text-caption tabular-nums text-muted-foreground" title="Rajipo">{member.rajipo.toLocaleString('en-IN')} Rajipo</span>
            <Button color="tertiary" size="sm" onPress={() => { setMember(null); setDays(null) }}>
              Change</Button>
          </div>
        ) : (
          <div className="relative">
            <TextField aria-label="Search a member" value={query} onChange={setQuery} size="md">
              <InputBase
                icon={Search}
                placeholder="Name or @username"
                inputClassName="pr-10"
                role="combobox"
                aria-expanded={results.length > 0}
                aria-controls={listId}
                autoComplete="off"
              />
            </TextField>
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="absolute right-0 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground hover:bg-muted"
              >
                <X className="h-4 w-4" />
              </button>
            )}
            {(results.length > 0 || (searched && query)) && (
              <ul id={listId} role="listbox" className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-hairline bg-white shadow-[0_12px_32px_-12px_rgba(28,28,30,0.35)]">
                {results.length === 0 ? (
                  <li className="px-4 py-3 text-body text-muted-foreground">No one matches “{query}” in your Kshetras.</li>
                ) : (
                  results.map((u) => (
                    <li key={u.id} role="option" aria-selected={false}>
                      <button type="button" onClick={() => pick(u)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted">
                        <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate font-medium">{u.displayName}</span>
                          <span className="block truncate text-caption text-muted-foreground">@{u.username}, {u.kshetra}</span>
                        </span>
                      </button>
                    </li>
                  ))
                )}
              </ul>
            )}
          </div>
        )}

        {member && (
          <div className="border-t border-border pt-4">
            <Breakdown username={member.username} />
          </div>
        )}

        {member && (
          <div className="flex flex-col gap-2 border-t border-border pt-4">
            <h3 className="text-body font-display">Last 30 days</h3>
            {pending || days === null ? (
              <div role="status" aria-label="Loading" className="flex flex-col gap-2">
                <Bone className="h-14 w-full" />
                <Bone className="h-14 w-full" />
                <Bone className="h-14 w-full" />
              </div>
            ) : days.every((d) => d.items.length === 0) ? (
              <p className="text-body text-muted-foreground">No ticks in the last 30 days.</p>
            ) : (
              days
                .filter((d) => d.items.length > 0)
                .map((d) => (
                  <div key={d.date} className="rounded-2xl p-3 text-body ring-1 ring-hairline">
                    <div className="flex items-center justify-between">
                      <p className="font-medium">{fmt(d.date)}</p>
                      <p className="text-caption text-muted-foreground tabular-nums">{d.total} Rajipo</p>
                    </div>
                    <p className="mt-0.5 text-caption text-muted-foreground">{d.items.map((i) => i.name).join(', ')}</p>
                  </div>
                ))
            )}
          </div>
        )}
      </div>
    </section>
  )
}
