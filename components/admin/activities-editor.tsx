'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { ArrowDown, ArrowUp, Pencil, Plus } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Switch } from '@/components/ui/switch'
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select'
import { createActivityAction, moveActivityAction, updateActivityAction } from '@/app/actions/admin'
import { ACTIVITY_GROUPS, GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface AdminActivity {
  id: string
  name: string
  group: string
  kind: 'main' | 'bonus'
  points: number
  active: boolean
  oneTime: boolean
  startDate: string | null
  endDate: string | null
  link: string | null
}

type Draft = Omit<AdminActivity, 'id' | 'link' | 'group'> & { link: string; group: ActivityGroup }

const blank: Draft = { name: '', group: 'other', kind: 'bonus', points: 10, active: true, oneTime: false, startDate: null, endDate: null, link: '' }

function toDraft(a: AdminActivity): Draft {
  return { ...a, link: a.link ?? '', group: (ACTIVITY_GROUPS as readonly string[]).includes(a.group) ? (a.group as ActivityGroup) : 'other' }
}

function Form({ initial, onSave, onCancel, saving }: { initial: Draft; onSave: (d: Draft) => void; onCancel: () => void; saving: boolean }) {
  const [d, setD] = useState(initial)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  return (
    <form
      className="flex flex-col gap-3 rounded-xl border border-stone bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(d)
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="act-name">Name</Label>
          <Input id="act-name" value={d.name} onChange={(e) => set('name', e.target.value)} maxLength={60} required className="h-11" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="act-points">Rajipo</Label>
          <Input id="act-points" type="number" min={0} max={1000} value={d.points} onChange={(e) => set('points', Number(e.target.value))} className="h-11" />
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label>List</Label>
          <Select value={d.kind} onValueChange={(v) => setD((x) => ({ ...x, kind: v as Draft['kind'], oneTime: v === 'main' ? false : x.oneTime }))}>
            <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="main">Main Aahanik (counts for streak)</SelectItem>
              <SelectItem value="bonus">Bonus Rajipo</SelectItem>
            </SelectContent>
          </Select>
        </div>
        <div className="flex flex-col gap-1.5">
          <Label>Group</Label>
          <Select value={d.group} onValueChange={(v) => set('group', v as ActivityGroup)}>
            <SelectTrigger className="h-11"><SelectValue /></SelectTrigger>
            <SelectContent>
              {ACTIVITY_GROUPS.map((g) => (
                <SelectItem key={g} value={g}>{GROUP_LABEL[g]}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      </div>
      <div className="flex flex-col gap-1.5">
        <Label htmlFor="act-link">Link (YouTube video, reading, etc.)</Label>
        <Input id="act-link" value={d.link} onChange={(e) => set('link', e.target.value)} placeholder="https://" className="h-11" />
      </div>
      {d.kind === 'bonus' && (
        <label className="flex items-center gap-3 text-[15px]">
          <Switch checked={d.oneTime} onCheckedChange={(v) => set('oneTime', v)} />
          One-time task (can be done once, not daily)
        </label>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="act-start">Show from (optional)</Label>
          <Input id="act-start" type="date" value={d.startDate ?? ''} onChange={(e) => set('startDate', e.target.value || null)} className="h-11" />
        </div>
        <div className="flex flex-col gap-1.5">
          <Label htmlFor="act-end">Show until (optional)</Label>
          <Input id="act-end" type="date" value={d.endDate ?? ''} onChange={(e) => set('endDate', e.target.value || null)} className="h-11" />
        </div>
      </div>
      <label className="flex items-center gap-3 text-[15px]">
        <Switch checked={d.active} onCheckedChange={(v) => set('active', v)} />
        Shown to everyone
      </label>
      <div className="flex gap-2">
        <Button type="submit" disabled={saving || !d.name.trim()} className="h-10 rounded-full px-5">{saving ? 'Saving…' : 'Save task'}</Button>
        <Button type="button" variant="ghost" onClick={onCancel} className="h-10 rounded-full">Cancel</Button>
      </div>
    </form>
  )
}

export function ActivitiesEditor({ activities }: { activities: AdminActivity[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pending, start] = useTransition()

  const save = (id: string | 'new', d: Draft) =>
    start(async () => {
      const input = { ...d, link: d.link }
      const res = id === 'new' ? await createActivityAction(input) : await updateActivityAction(id, input)
      if (res.ok) {
        toast.success(id === 'new' ? 'Task added' : 'Task saved')
        setEditing(null)
        router.refresh()
      } else toast.error(res.error)
    })

  const move = (id: string, dir: -1 | 1) =>
    start(async () => {
      const res = await moveActivityAction(id, dir)
      if (res.ok) router.refresh()
      else toast.error(res.error)
    })

  const section = (kind: 'main' | 'bonus') => {
    const list = activities.filter((a) => a.kind === kind)
    return (
      <div>
        <h3 className="mb-2 text-[18px] font-extrabold">{kind === 'main' ? 'Main Aahanik' : 'Bonus Rajipo'}</h3>
        <ul className="divide-y divide-stone rounded-xl border border-stone">
          {list.map((a, i) =>
            editing === a.id ? (
              <li key={a.id} className="p-2">
                <Form initial={toDraft(a)} saving={pending} onCancel={() => setEditing(null)} onSave={(d) => save(a.id, d)} />
              </li>
            ) : (
              <li key={a.id} className={cn('flex items-center gap-2 px-3 py-2', !a.active && 'opacity-55')}>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="truncate text-[13px] text-muted-foreground">
                    {GROUP_LABEL[(ACTIVITY_GROUPS as readonly string[]).includes(a.group) ? (a.group as ActivityGroup) : 'other']}, +{a.points}
                    {a.oneTime ? ', one-time' : ''}
                    {!a.active ? ', hidden' : ''}
                    {a.link ? ', has link' : ''}
                  </p>
                </div>
                <Button variant="ghost" size="icon" aria-label={`Move ${a.name} up`} disabled={pending || i === 0} onClick={() => move(a.id, -1)}>
                  <ArrowUp className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Move ${a.name} down`} disabled={pending || i === list.length - 1} onClick={() => move(a.id, 1)}>
                  <ArrowDown className="h-4 w-4" />
                </Button>
                <Button variant="ghost" size="icon" aria-label={`Edit ${a.name}`} onClick={() => setEditing(a.id)}>
                  <Pencil className="h-4 w-4" />
                </Button>
              </li>
            ),
          )}
        </ul>
      </div>
    )
  }

  return (
    <section className="flex flex-col gap-5">
      <div>
        <h2 className="text-[24px] font-extrabold">Tasks</h2>
        <p className="mt-1 max-w-[60ch] text-muted-foreground">
          Main tasks fill the progress ring and count for the streak. Changing points affects new ticks only; past days keep what they earned.
        </p>
      </div>
      {section('main')}
      {section('bonus')}
      {editing === 'new' ? (
        <Form initial={blank} saving={pending} onCancel={() => setEditing(null)} onSave={(d) => save('new', d)} />
      ) : (
        <Button variant="outline" className="h-11 gap-2 self-start rounded-full border-stone" onClick={() => setEditing('new')}>
          <Plus className="h-4 w-4" />
          Add a task
        </Button>
      )}
    </section>
  )
}
