'use client'

import { useEffect, useId, useState, useTransition } from 'react'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Search, X } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { Bone } from '@/components/skeletons'
import { getMemberLogsAction, searchMembersAction } from '@/app/actions/admin'
import type { DailyLogDay, LogMember } from '@/lib/dal/admin-logs'
import { toast } from 'sonner'

const fmt = (d: string) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })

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
        <h2 className="font-display text-heading">Daily logs</h2>
        <p className="text-body text-muted-foreground">30 days of ticks for one member, to help and encourage them.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        {member ? (
          <div className="flex items-center gap-3 rounded-xl border border-border px-3 py-2">
            <UserAvatar name={member.displayName} src={member.avatarUrl} className="h-9 w-9" />
            <div className="min-w-0 flex-1">
              <p className="truncate font-medium leading-tight">{member.displayName}</p>
              <p className="truncate text-caption text-muted-foreground">@{member.username}, {member.kshetra}</p>
            </div>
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
          <div className="flex flex-col gap-2 border-t border-border pt-4">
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
