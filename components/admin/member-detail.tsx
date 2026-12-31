'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { Badge } from '@/components/base/badges/badges'
import { AtSign, ChevronDown } from '@/components/icons'
import { UserAvatar } from '@/components/user-avatar'
import { Bone } from '@/components/skeletons'
import { GunCard } from '@/components/gun-card'
import { Input } from '@/components/base/input/input'
import { TextArea } from '@/components/base/textarea/textarea'
import { Button } from '@/components/base/buttons/button'
import { Select } from '@/components/base/select/select'
import { getMemberBreakdownAction, getMemberGunsAction, getMemberLogsAction, adminUpdateProfileAction } from '@/app/actions/admin'
import type { ActivityStat, DailyLogDay, LogMember } from '@/lib/dal/admin-logs'
import type { GunView } from '@/lib/dal/guns'
import type { Role } from '@/db'
import { KSHETRAS, type Kshetra } from '@/lib/constants'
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
            value === o.id ? 'bg-background text-ink shadow-sm' : 'text-ink-soft',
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
        ) : data.every((d) => d.items.length === 0 && !d.none) ? (
          <p className="text-body text-muted-foreground">No ticks in the last 30 days.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {data
              .filter((d) => d.items.length > 0 || d.none)
              .map((d) => (
                <div key={d.date} className="rounded-2xl p-3 text-body ring-1 ring-hairline">
                  <div className="flex items-center justify-between">
                    <p className="font-medium">{fmtDay(d.date)}</p>
                    <p className="text-caption text-muted-foreground tabular-nums">{d.total} Rajipo</p>
                  </div>
                  <p className="mt-0.5 text-caption text-muted-foreground">{d.none ? 'No Aahanik' : d.items.map((i) => i.name).join(', ')}</p>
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

/** A Kshetra admin may only move a member into a Kshetra they themselves moderate — the
 * server re-checks this (lib/dal/users.ts's adminUpdateProfile); this just keeps the
 * picklist from offering a choice that would be rejected. null = app admin, any Kshetra. */
function EditProfile({ member, allowedKshetras, onSaved }: { member: LogMember; allowedKshetras: string[] | null; onSaved: (next: Pick<LogMember, 'username' | 'displayName' | 'bio' | 'kshetra'>) => void }) {
  const [open, setOpen] = useState(false)
  const [username, setUsername] = useState(member.username)
  const [displayName, setDisplayName] = useState(member.displayName)
  const [bio, setBio] = useState(member.bio ?? '')
  const [kshetra, setKshetra] = useState(member.kshetra)
  const [saving, startSave] = useTransition()
  const kshetraChoices = allowedKshetras === null ? [...KSHETRAS] : [...new Set([member.kshetra, ...allowedKshetras])]

  const save = () =>
    startSave(async () => {
      const res = await adminUpdateProfileAction({ targetUsername: member.username, username, displayName, bio, kshetra: kshetra as Kshetra })
      if (res.ok) {
        toast.success('Changes saved')
        onSaved({ username, displayName, bio: bio || null, kshetra })
      } else toast.error(res.error)
    })

  return (
    <div className="flex flex-col gap-2">
      <button type="button" onClick={() => setOpen((v) => !v)} className="flex items-center justify-between gap-3 text-left">
        <h3 className="text-body font-display">Edit profile</h3>
        <ChevronDown className={cn('h-4 w-4 text-muted-foreground transition-transform duration-150', open && 'rotate-180')} />
      </button>
      {open && (
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault()
            save()
          }}
        >
          <Input label="Username" id={`admin-username-${member.id}`} icon={AtSign} value={username} onChange={(v) => setUsername(v.toLowerCase())} maxLength={20} />
          <Input label="Name" id={`admin-name-${member.id}`} value={displayName} onChange={setDisplayName} maxLength={60} />
          <TextArea label="Bio" id={`admin-bio-${member.id}`} value={bio} onChange={setBio} maxLength={280} rows={3} placeholder="A line about them" />
          <Select
            label="Kshetra"
            selectedKey={kshetra}
            onSelectionChange={(key) => setKshetra(String(key))}
            items={kshetraChoices.map((k) => ({ id: k, label: k }))}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>
          <Button type="submit" isDisabled={saving} className="h-11 self-start rounded-full px-6">
            {saving ? 'Saving…' : 'Save changes'}
          </Button>
        </form>
      )}
    </div>
  )
}

/** Full admin view of one member — stats, activity breakdown, ગુણ, the last 30 days, and
 * (for whichever admin is allowed to moderate this member's Kshetra) an edit form — reached
 * from the Users directory (so a Kshetra admin already picked a member by clicking a row; no
 * in-page search here). */
export function MemberDetail({
  member: initialMember,
  viewerUsername,
  viewerIsAppAdmin,
  viewerAdminKshetras,
}: {
  member: LogMember
  viewerUsername: string
  viewerIsAppAdmin: boolean
  viewerAdminKshetras: string[]
}) {
  const router = useRouter()
  const [member, setMember] = useState(initialMember)

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-4 rounded-[24px] bg-background p-4 shadow-card">
        <div className="flex items-center gap-3">
          <UserAvatar name={member.displayName} src={member.avatarUrl} className="h-11 w-11" />
          <div className="min-w-0">
            <p className="truncate font-medium leading-tight">{member.displayName}</p>
            <p className="truncate text-caption text-muted-foreground">@{member.username}, {member.kshetra}</p>
            {member.role !== 'member' && (
              <Badge size="sm" color={member.role === 'admin' ? 'brand' : 'gray'} className="mt-1">
                {ROLE_LABEL[member.role]}
              </Badge>
            )}
          </div>
        </div>
        <div className="grid grid-cols-3 gap-3 border-y border-hairline py-3 text-center">
          <Stat value={member.rajipo.toLocaleString('en-IN')} label="Rajipo" />
          <Stat value={`${member.streak}d`} label="Streak" />
          <Stat value={member.kshetra} label="Kshetra" />
          <Stat value={String(member.daysLoggedCount)} label="Total days logged" />
          <Stat value={`${member.longestStreak}d`} label="Longest streak" />
          <Stat value={String(member.perfectDaysCount)} label="Super days" />
        </div>
      </div>

      <div className="rounded-[24px] bg-background p-4 shadow-card">
        <EditProfile
          member={member}
          allowedKshetras={viewerIsAppAdmin ? null : viewerAdminKshetras}
          onSaved={(next) => {
            setMember((m) => ({ ...m, ...next }))
            // The URL (and the Kshetra report/users list cache) is keyed by the old username.
            if (next.username !== member.username) router.replace(`/admin/users/${next.username}`)
          }}
        />
      </div>

      <div className="rounded-[24px] bg-background p-4 shadow-card">
        <Breakdown username={member.username} />
      </div>

      <div className="rounded-[24px] bg-background p-4 shadow-card">
        <Guns username={member.username} viewerUsername={viewerUsername} />
      </div>

      <div className="rounded-[24px] bg-background p-4 shadow-card">
        <DailyLog username={member.username} />
      </div>
    </div>
  )
}
