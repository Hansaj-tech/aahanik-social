'use client'

import { useEffect, useId, useState, useTransition } from 'react'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Badge } from '@/components/base/badges/badges'
import { Search, X } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { Bone } from '@/components/skeletons'
import { GunCard } from '@/components/gun-card'
import { getMemberBreakdownAction, getMemberGunsAction, getMemberLogsAction, searchMembersAction } from '@/app/actions/admin'
import type { ActivityStat, DailyLogDay, LogMember } from '@/lib/dal/admin-logs'
import { ChevronDown } from '@/components/icons'
import type { GunView } from '@/lib/dal/guns'
import type { Role } from '@/db'
import { toast } from 'sonner'
import { cn } from '@/lib/utils'

type Period = 'month' | 'lifetime'
type GunTab = 'received' | 'written'

const ROLE_LABEL: Record<Role, string> = { member: 'Member', kshetra_admin: 'Kshetra admin', admin: 'App admin' }

function Pill<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  return (
    <div className="flex rounded-full bg-hairline p-1">
      {options.map((o) => (
        <button
          key={o.id}
          type="button"
          onClick={() => onChange(o.id)}
          className={cn(
            'h-8 rounded-full px-3 text-caption font-medium transition-[background-color,color] duration-150',
            value === o.id ? 'bg-white text-ink shadow-sm' : 'text-ink-soft',
          )}
        >
          {o.label}
        </button>
      ))}
    </div>
  )
}

function Stat({ value, label }: { value: string; label: string }) {
  return (
    <div>
      <p className="font-display text-heading tabular-nums">{value}</p>
      <p className="text-caption text-muted-foreground">{label}</p>
    </div>
  )
}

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
        <Pill
          value={period}
          onChange={setPeriod}
          options={[
            { id: 'month', label: 'This month' },
            { id: 'lifetime', label: 'Lifetime' },
          ]}
        />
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
          <p className="text-caption font-medium text-brand-700">
            {period === 'month' ? 'This month' : 'Lifetime'} — {data.totalDays} day{data.totalDays === 1 ? '' : 's'} logged
          </p>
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

const fmtDay = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

function DailyLog({ username }: { username: string }) {
  const [open, setOpen] = useState(false)
  const [data, setData] = useState<DailyLogDay[] | null>(null)
  const [pending, start] = useTransition()

  const toggle = () => {
    if (!open && data === null) {
      start(async () => {
        const res = await getMemberLogsAction(username)
        if (res.ok) setData(res.data?.days ?? [])
        else toast.error(res.error)
      })
    }
    setOpen((v) => !v)
  }

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={toggle} className="flex items-center justify-between gap-3 text-left">
        <h3 className="text-body font-display">Last 30 days</h3>
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-150', open && 'rotate-180')} />
      </button>
      {open && (
        pending || data === null ? (
          <div role="status" aria-label="Loading" className="flex flex-col gap-2">
            <Bone className="h-14 w-full" />
            <Bone className="h-14 w-full" />
            <Bone className="h-14 w-full" />
          </div>
        ) : data.every((d) => d.items.length === 0) ? (
          <p className="text-body text-muted-foreground">No ticks in the last 30 days.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data
              .filter((d) => d.items.length > 0)
              .map((d) => (
                <div key={d.date} className="rounded-2xl p-3 text-body ring-1 ring-hairline">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{fmtDay(d.date)}</p>
                    <p className="text-caption text-muted-foreground tabular-nums">{d.total} Rajipo</p>
                  </div>
                  <p className="mt-0.5 text-caption text-muted-foreground">{d.items.map((i) => i.name).join(', ')}</p>
                </div>
              ))}
          </div>
        )
      )}
    </div>
  )
}

function Guns({ username, viewerUsername }: { username: string; viewerUsername: string }) {
  const [tab, setTab] = useState<GunTab>('received')
  const [data, setData] = useState<GunView[] | null>(null)
  const [pending, start] = useTransition()

  useEffect(() => {
    start(async () => {
      const res = await getMemberGunsAction(username, tab)
      if (res.ok) setData(res.data)
      else toast.error(res.error)
    })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [username, tab])

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-3">
        <h3 className="text-body font-display">ગુણ</h3>
        <Pill
          value={tab}
          onChange={setTab}
          options={[
            { id: 'received', label: 'Received' },
            { id: 'written', label: 'Written' },
          ]}
        />
      </div>
      {pending || !data ? (
        <div className="flex flex-col gap-2">
          <Bone className="h-24 w-full" />
          <Bone className="h-24 w-full" />
        </div>
      ) : data.length === 0 ? (
        <p className="text-body text-muted-foreground">{tab === 'received' ? 'No ગુણ received yet.' : 'Has not written any ગુણ yet.'}</p>
      ) : (
        <div className="flex flex-col gap-3">
          {data.map((g) => (
            <GunCard key={g.id} gun={g} viewerUsername={viewerUsername} />
          ))}
        </div>
      )}
    </div>
  )
}

export function MemberLogs({ viewerUsername }: { viewerUsername: string }) {
  const listId = useId()
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<LogMember[]>([])
  const [searched, setSearched] = useState(false)
  const [member, setMember] = useState<LogMember | null>(null)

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

  return (
    <section className="rounded-[24px] bg-white shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Member activity</h2>
        <p className="text-body text-muted-foreground">Search a member to see their stats, activity breakdown, and ગુણ.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-5">
        {member ? (
          <div className="flex flex-col gap-4 rounded-2xl border border-border p-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <UserAvatar name={member.displayName} src={member.avatarUrl} className="h-11 w-11" />
                <div className="min-w-0">
                  <p className="truncate font-medium leading-tight">{member.displayName}</p>
                  <p className="truncate text-caption text-muted-foreground">@{member.username}</p>
                  {member.role !== 'member' && (
                    <Badge size="sm" color={member.role === 'admin' ? 'brand' : 'gray'} className="mt-1">
                      {ROLE_LABEL[member.role]}
                    </Badge>
                  )}
                </div>
              </div>
              <Button color="tertiary" size="sm" onPress={() => setMember(null)}>
                Change
              </Button>
            </div>
            <div className="grid grid-cols-3 gap-3 border-y border-hairline py-3 text-center">
              <Stat value={member.rajipo.toLocaleString('en-IN')} label="Rajipo" />
              <Stat value={`${member.streak}d`} label="Streak" />
              <Stat value={member.kshetra} label="Kshetra" />
              <Stat value={String(member.daysLoggedCount)} label="Total days logged" />
              <Stat value={`${member.longestStreak}d`} label="Longest streak" />
              <Stat value={String(member.perfectDaysCount)} label="100% days" />
            </div>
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
                      <button type="button" onClick={() => { setMember(u); setQuery('') }} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted">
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
          <div className="border-t border-border pt-4">
            <Guns username={member.username} viewerUsername={viewerUsername} />
          </div>
        )}

        {member && (
          <div className="border-t border-border pt-4">
            <DailyLog username={member.username} />
          </div>
        )}
      </div>
    </section>
  )
}
