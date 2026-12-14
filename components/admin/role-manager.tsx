'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { toast } from 'sonner'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { setRoleAction } from '@/app/actions/admin'
import { KSHETRAS, type Kshetra } from '@/lib/constants'
import { cn } from '@/lib/utils'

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
    <Card>
      <CardHeader>
        <CardTitle>Roles</CardTitle>
        <CardDescription>Kshetra admins approve ગુણ and can see daily logs for their Kshetras.</CardDescription>
      </CardHeader>
      <CardContent className="flex flex-col gap-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_180px]">
          <div className="flex flex-col gap-2">
            <Label>Username</Label>
            <Input value={username} onChange={(e) => setUsername(e.target.value.toLowerCase())} placeholder="@username" />
          </div>
          <div className="flex flex-col gap-2">
            <Label>Role</Label>
            <Select value={role} onValueChange={(v) => setRole(v as Role)}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(ROLE_LABEL) as Role[]).map((r) => (
                  <SelectItem key={r} value={r}>
                    {ROLE_LABEL[r]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>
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
                  className={cn(
                    'rounded-full border px-3 py-1 text-body',
                    on ? 'border-primary bg-primary text-primary-foreground' : 'border-border text-muted-foreground',
                  )}
                >
                  {k}
                </button>
              )
            })}
          </div>
        )}
        <Button onClick={() => save()} disabled={pending || !username} className="self-end">
          Save role
        </Button>

        <div className="flex flex-col gap-2 border-t border-border pt-4">
          {staff.map((s) => (
            <div key={s.username} className="flex items-center gap-3 rounded-md border border-border p-3 text-body">
              <div className="min-w-0 flex-1">
                <p className="truncate font-medium">{s.displayName}</p>
                <p className="truncate text-micro text-muted-foreground">@{s.username}</p>
              </div>
              <Badge variant={s.role === 'admin' ? 'default' : 'secondary'}>{ROLE_LABEL[s.role]}</Badge>
              {s.role === 'kshetra_admin' && <span className="text-micro text-muted-foreground">{s.adminKshetras.join(', ')}</span>}
              <Button variant="ghost" size="sm" disabled={pending} onClick={() => save(s.username, 'member', [])}>
                Remove
              </Button>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  )
}
