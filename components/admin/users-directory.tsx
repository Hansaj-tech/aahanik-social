'use client'

import { useMemo, useState } from 'react'
import { TapLink } from '@/components/tap-link'
import { UserAvatar } from '@/components/user-avatar'
import { InputBase, TextField } from '@/components/base/input/input'
import { Select } from '@/components/base/select/select'
import { ChevronRight, Search, StreakIcon } from '@/components/icons'
import { chip } from '@/components/segmented'
import { KSHETRAS } from '@/lib/constants'
import { politeName } from '@/lib/format'
import type { LogMember } from '@/lib/dal/admin-logs'
import { cn } from '@/lib/utils'

type Sort = 'rajipo' | 'streak' | 'name'

const SORTS: { id: Sort; label: string }[] = [
  { id: 'rajipo', label: 'Rajipo (high to low)' },
  { id: 'streak', label: 'Streak (high to low)' },
  { id: 'name', label: 'Name (A–Z)' },
]

/** Every member, admin-only: filter by Kshetra, search by name or username, sort — no pagination, a small admin tool. */
export function UsersDirectory({ members }: { members: LogMember[] }) {
  const [kshetra, setKshetra] = useState<string | null>(null)
  const [query, setQuery] = useState('')
  const [sort, setSort] = useState<Sort>('rajipo')

  const counts = useMemo(() => {
    const m = new Map<string, number>()
    for (const u of members) m.set(u.kshetra, (m.get(u.kshetra) ?? 0) + 1)
    return m
  }, [members])

  const chips = useMemo(() => KSHETRAS.filter((k) => counts.has(k)).map((k) => ({ id: k, count: counts.get(k) ?? 0 })), [counts])

  const rows = useMemo(() => {
    const q = query.trim().toLowerCase()
    let list = members
    if (kshetra) list = list.filter((u) => u.kshetra === kshetra)
    if (q) list = list.filter((u) => u.username.toLowerCase().includes(q) || u.displayName.toLowerCase().includes(q))
    const sorted = [...list]
    if (sort === 'rajipo') sorted.sort((a, b) => b.rajipo - a.rajipo)
    else if (sort === 'streak') sorted.sort((a, b) => b.streak - a.streak)
    else sorted.sort((a, b) => a.displayName.localeCompare(b.displayName))
    return sorted
  }, [members, kshetra, query, sort])

  return (
    <section className="flex flex-col gap-4">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-display font-display">Users</h1>
          <p className="text-body text-muted-foreground">{members.length.toLocaleString('en-IN')} members</p>
        </div>
        <Select aria-label="Sort" selectedKey={sort} onSelectionChange={(key) => setSort(key as Sort)} className="w-[190px]" items={SORTS}>
          {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
      </header>

      <div className="-mx-4 flex gap-2 overflow-x-auto px-4 scrollbar-hide">
        <button type="button" onClick={() => setKshetra(null)} className={chip(kshetra === null)}>
          All ({members.length})
        </button>
        {chips.map((c) => (
          <button key={c.id} type="button" onClick={() => setKshetra(c.id)} className={chip(kshetra === c.id)}>
            {c.id} ({c.count})
          </button>
        ))}
      </div>

      <TextField aria-label="Search by username" value={query} onChange={setQuery} size="md">
        <InputBase icon={Search} placeholder="Search by name or @username" />
      </TextField>

      <div className="overflow-hidden rounded-[24px] bg-background shadow-card">
        {rows.length === 0 ? (
          <p className="px-4 py-6 text-body text-muted-foreground">No one matches.</p>
        ) : (
          <ul className="divide-y divide-hairline">
            {rows.map((u) => (
              <li key={u.id}>
                <TapLink href={`/admin/users/${u.username}`} className="flex items-center gap-3 px-4 py-3 active:bg-surface">
                  <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-body font-medium">{politeName(u)}</span>
                    <span className="block truncate text-caption text-muted-foreground">@{u.username}, {u.kshetra}</span>
                  </span>
                  <span className="flex shrink-0 items-center gap-1 text-caption tabular-nums text-muted-foreground" title="Streak">
                    <StreakIcon className={cn('h-3.5 w-3.5', u.streak ? 'text-genda' : 'text-muted-foreground/40')} />
                    {u.streak}
                  </span>
                  <span className="w-20 shrink-0 text-right font-display text-body tabular-nums">{u.rajipo.toLocaleString('en-IN')}</span>
                  <ChevronRight aria-hidden className="h-4 w-4 shrink-0 text-muted-foreground" />
                </TapLink>
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  )
}
