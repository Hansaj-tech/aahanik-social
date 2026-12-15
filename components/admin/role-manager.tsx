'use client'

import { chip } from '@/components/segmented'
import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Input } from '@/components/base/input/input'
import { Button } from '@/components/base/buttons/button'
import { Badge } from '@/components/base/badges/badges'
import { Select } from '@/components/base/select/select'
import { setRoleAction } from '@/app/actions/admin'
import { KSHETRAS, type Kshetra } from '@/lib/constants'

type Role = 'member' | 'kshetra_admin' | 'admin'
interface Staff {
  username: string
  displayName: string
  role: Role
  adminKshetras: string[]
}

const ROLE_LABEL: Record<Role, string> = { member: 'Member', kshetra_admin: 'Kshetra admin', admin: 'App admin' }

export function RoleManager({ staff }: { staff: Staff[] }) {
  const router = useRouter()
  const [username, setUsername] = useState('')
  const [role, setRole] = useState<Role>('kshetra_admin')
  const [ks, setKs] = useState<Kshetra[]>([])
  const [pending, start] = useTransition()

  const save = (u = username, r = role, k = ks) =>
    start(async () => {
      const res = await setRoleAction({ username: u.replace(/^@/, ''), role: r, adminKshetras: k })
      if (res.ok) {
        toast.success('Role updated')
        setUsername('')
        setKs([])
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <section className="overflow-hidden rounded-[24px] bg-white shadow-card">
      <header className="flex flex-col gap-1 px-6 pt-6">
        <h2 className="font-display text-heading">Roles</h2>
        <p className="text-body text-muted-foreground">Kshetra admins approve ગુણ and can see daily logs for their Kshetras.</p>
      </header>
      <div className="px-6 py-6 flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <Input label="Username" value={username} onChange={(v) => setUsername(v.toLowerCase())} placeholder="@username" />
          <Select
            label="Role"
            value={role}
            onChange={(key) => {
              const v = String(key)
              setRole(v as Role)
            }}
            items={[...(Object.keys(ROLE_LABEL) as Role[]).map((r) => ({ id: r, label: ROLE_LABEL[r] }))]}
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
        <Button onPress={() => save()} isDisabled={pending || !username} className="self-end">
          Save role</Button>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          {staff.map((s) => (
            <div key={s.username} className="flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border border-border p-3 text-body">
              <div className="min-w-0 basis-full">
                <p className="truncate font-medium">{s.displayName}</p>
                <p className="truncate text-caption text-muted-foreground">@{s.username}</p>
              </div>
              <Badge size="sm" color={s.role === 'admin' ? 'brand' : 'gray'}>{ROLE_LABEL[s.role]}</Badge>
              {s.role === 'kshetra_admin' && <span className="text-caption text-muted-foreground">{s.adminKshetras.join(', ')}</span>}
              <Button color="tertiary" size="sm" isDisabled={pending} onPress={() => save(s.username, 'member', [])}>
                Remove</Button>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}
