'use client'

import { chip } from '@/components/segmented'
import { useEffect, useId, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { InputBase, TextField } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Badge } from '@/components/base/badges/badges'
import { Select } from '@/components/base/select/select'
import { Search, X } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { setRoleAction } from '@/app/actions/admin'
import { searchUsersAction } from '@/app/actions/guns'
import { KSHETRAS, type Kshetra } from '@/lib/constants'
import type { PublicUser } from '@/lib/dal/users'

type Role = 'member' | 'kshetra_admin' | 'admin' | 'superadmin'
interface Staff {
  username: string
  displayName: string
  avatarUrl: string | null
  role: Role
  adminKshetras: string[]
}

const ROLE_LABEL: Record<Role, string> = { member: 'Member', kshetra_admin: 'Kshetra admin', admin: 'App admin', superadmin: 'Superadmin' }
const ADMIN_TIER: Role[] = ['admin', 'superadmin']

/** `canManageAdmins` is true only for the superadmin themself — everyone else (app
 * admins included) can manage member/kshetra_admin roles but not the admin tier;
 * the server enforces this too (lib/dal/users.ts's setRole), this just keeps the
 * UI from offering an action that would only come back as an error. */
export function RoleManager({ staff, canManageAdmins }: { staff: Staff[]; canManageAdmins: boolean }) {
  const router = useRouter()
  const listId = useId()
  const [person, setPerson] = useState<PublicUser | null>(null)
  const [query, setQuery] = useState('')
  const [results, setResults] = useState<PublicUser[]>([])
  const [searched, setSearched] = useState(false)
  const [role, setRole] = useState<Role>('kshetra_admin')
  const [ks, setKs] = useState<Kshetra[]>([])
  const [pending, start] = useTransition()

  useEffect(() => {
    if (person || query.trim().length < 1) {
      setResults([])
      setSearched(false)
      return
    }
    const t = setTimeout(async () => {
      const res = await searchUsersAction(query)
      if (res.ok) setResults(res.data)
      setSearched(true)
    }, 250)
    return () => clearTimeout(t)
  }, [query, person])

  const save = (u: string, r: Role, k: Kshetra[]) =>
    start(async () => {
      const res = await setRoleAction({ username: u, role: r, adminKshetras: k })
      if (res.ok) {
        toast.success('Role updated')
        setPerson(null)
        setQuery('')
        setKs([])
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <section className="overflow-hidden rounded-[24px] bg-background shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Roles</h2>
        <p className="text-body text-muted-foreground">Kshetra admins approve ગુણ and can see daily logs for their Kshetras.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          {person ? (
            <div className="flex items-center gap-3 rounded-xl border border-border px-3 py-2">
              <UserAvatar name={person.displayName} src={person.avatarUrl} className="h-8 w-8" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium leading-tight">{person.displayName}</p>
                <p className="truncate text-caption text-muted-foreground">@{person.username}</p>
              </div>
              <Button color="tertiary" size="sm" onPress={() => setPerson(null)}>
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
                <ul id={listId} role="listbox" className="absolute z-10 mt-2 w-full overflow-hidden rounded-2xl border border-hairline bg-background shadow-[0_12px_32px_-12px_rgba(28,28,30,0.35)]">
                  {results.length === 0 ? (
                    <li className="px-4 py-3 text-body text-muted-foreground">No one matches “{query}”.</li>
                  ) : (
                    results.map((u) => (
                      <li key={u.id} role="option" aria-selected={false}>
                        <button
                          type="button"
                          onClick={() => {
                            setPerson(u)
                            setQuery('')
                          }}
                          className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-muted"
                        >
                          <UserAvatar name={u.displayName} src={u.avatarUrl} className="h-9 w-9" />
                          <span className="min-w-0 flex-1">
                            <span className="block truncate font-medium">{u.displayName}</span>
                            <span className="block truncate text-caption text-muted-foreground">
                              @{u.username}, {u.kshetra}
                            </span>
                          </span>
                        </button>
                      </li>
                    ))
                  )}
                </ul>
              )}
            </div>
          )}
          <Select
            label="Role"
            selectedKey={role}
            onSelectionChange={(key) => {
              const v = String(key)
              setRole(v as Role)
            }}
            items={(Object.keys(ROLE_LABEL) as Role[])
              .filter((r) => canManageAdmins || !ADMIN_TIER.includes(r))
              .map((r) => ({ id: r, label: ROLE_LABEL[r] }))}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>
        </div>
        {role === 'kshetra_admin' && (
          <div className="flex flex-wrap gap-2">
            {KSHETRAS.map((k) => {
              const on = ks.includes(k)
              return (
                <button
                  key={k}
                  type="button"
                  onClick={() => setKs(on ? ks.filter((x) => x !== k) : [...ks, k])}
                  aria-pressed={on}
                  className={chip(on)}
                >
                  {k}
                </button>
              )
            })}
          </div>
        )}
        <Button onPress={() => person && save(person.username, role, ks)} isDisabled={pending || !person} className="self-end">
          Save role</Button>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          {staff.map((s) => (
            <div key={s.username} className="flex flex-wrap items-center gap-3 rounded-2xl p-3 text-body ring-1 ring-hairline">
              <UserAvatar name={s.displayName} src={s.avatarUrl} className="h-9 w-9" />
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.displayName}</p>
                <p className="truncate text-caption text-muted-foreground">@{s.username}</p>
              </div>
              <Badge size="sm" color={s.role === 'superadmin' ? 'warning' : s.role === 'admin' ? 'brand' : 'gray'}>{ROLE_LABEL[s.role]}</Badge>
              {s.role === 'kshetra_admin' && <span className="text-caption text-muted-foreground">{s.adminKshetras.join(', ')}</span>}
              {(canManageAdmins || !ADMIN_TIER.includes(s.role)) && (
                <Button color="tertiary" size="sm" isDisabled={pending} onPress={() => save(s.username, 'member', [])}>
                  Remove</Button>
              )}
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
