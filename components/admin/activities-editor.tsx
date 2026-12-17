'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AartiIcon, ArrowDown, ArrowUp, MansiIcon, OtherIcon, Pencil, PoojaIcon, Plus, VanchanIcon } from '@/components/icons'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { Toggle } from '@/components/base/toggle/toggle'
import { Select } from '@/components/base/select/select'
import { createActivityAction, moveActivityAction, updateActivityAction } from '@/app/actions/admin'
import { ACTIVITY_GROUPS, GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import { cn } from '@/lib/utils'

export interface AdminActivity {
  id: string
  name: string
  group: string
  kind: 'main' | 'bonus'
  category?: string | null
  points: number
  active: boolean
  oneTime: boolean
  startDate: string | null
  endDate: string | null
  link: string | null
}

type Draft = Omit<AdminActivity, 'id' | 'link' | 'group' | 'category'> & { link: string; group: ActivityGroup; category: string }

const blank: Draft = { name: '', group: 'other', kind: 'bonus', category: '', points: 10, active: true, oneTime: false, startDate: null, endDate: null, link: '' }

const GROUP_ICON: Record<ActivityGroup, typeof AartiIcon> = {
  aarti: AartiIcon,
  mansi: MansiIcon,
  vanchan: VanchanIcon,
  pooja: PoojaIcon,
  other: OtherIcon,
}

function toDraft(a: AdminActivity): Draft {
  return { ...a, link: a.link ?? '', category: a.category ?? '', group: (ACTIVITY_GROUPS as readonly string[]).includes(a.group) ? (a.group as ActivityGroup) : 'other' }
}

function Form({
  initial,
  categories,
  onSave,
  onCancel,
  saving,
}: {
  initial: Draft
  categories: string[]
  onSave: (d: Draft) => void
  onCancel: () => void
  saving: boolean
}) {
  const [d, setD] = useState(initial)
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => setD((x) => ({ ...x, [k]: v }))
  return (
    <form
      className="flex flex-col gap-3 rounded-2xl border border-hairline bg-white p-4"
      onSubmit={(e) => {
        e.preventDefault()
        onSave(d)
      }}
    >
      <div className="grid gap-3 sm:grid-cols-[1fr_120px]">
        <Input label="Name" id="act-name" value={d.name} onChange={(v) => set('name', v)} maxLength={60} isRequired />
        <Input label="Rajipo" id="act-points" type="number" value={String(d.points)} onChange={(v) => set('points', Number(v))} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <Select
          label="List"
          selectedKey={d.kind}
          onSelectionChange={(key) => {
            const v = String(key)
            setD((x) => ({ ...x, kind: v as Draft['kind'], oneTime: v === 'main' ? false : x.oneTime }))
          }}
          items={[{ id: 'main', label: "Main Aahanik (counts for streak)" }, { id: 'bonus', label: "Bonus Rajipo" }]}
        >
          {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
        <Select
          label="Group"
          selectedKey={d.group}
          onSelectionChange={(key) => {
            const v = String(key)
            set('group', v as ActivityGroup)
          }}
          items={[...ACTIVITY_GROUPS.map((g) => ({ id: g, label: GROUP_LABEL[g] }))]}
        >
          {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
        </Select>
      </div>
      <Input label="Link (YouTube video, reading, etc.)" id="act-link" value={d.link} onChange={(v) => set('link', v)} placeholder="https://" />
      {d.kind === 'bonus' && (
        <>
          <Input
            label="Category (optional)"
            id="act-category"
            value={d.category}
            onChange={(v) => set('category', v)}
            placeholder="Bonus Rajipo"
            hint="Groups this task under its own heading on Home, instead of the default Bonus Rajipo one."
            maxLength={40}
          />
          {categories.length > 0 && (
            <div className="-mt-1 flex flex-wrap gap-1.5">
              {categories.map((c) => (
                <button
                  key={c}
                  type="button"
                  onClick={() => set('category', c)}
                  className={cn('rounded-full border px-2.5 py-1 text-caption', d.category === c ? 'border-brand-600 bg-brand-50 text-brand-700' : 'border-hairline text-muted-foreground')}
                >
                  {c}
                </button>
              ))}
            </div>
          )}
          <Toggle size="md" label="One-time task" hint="Can be done once, not daily" isSelected={d.oneTime} onChange={(v) => set('oneTime', v)} />
        </>
      )}
      <div className="grid gap-3 sm:grid-cols-2">
        <Input label="Show from (optional)" id="act-start" type="date" value={d.startDate ?? ''} onChange={(v) => set('startDate', v || null)} />
        <Input label="Show until (optional)" id="act-end" type="date" value={d.endDate ?? ''} onChange={(v) => set('endDate', v || null)} />
      </div>
      <Toggle size="md" label="Shown to everyone" isSelected={d.active} onChange={(v) => set('active', v)} />
      <div className="flex gap-2">
        <Button type="submit" isDisabled={saving || !d.name.trim()} >{saving ? 'Saving…' : 'Save task'}</Button>
        <Button type="button" color="tertiary" onPress={onCancel}>Cancel</Button>
      </div>
    </form>
  )
}

export function ActivitiesEditor({ activities }: { activities: AdminActivity[] }) {
  const router = useRouter()
  const [editing, setEditing] = useState<string | 'new' | null>(null)
  const [pending, start] = useTransition()
  const categories = [...new Set(activities.map((a) => a.category).filter((c): c is string => !!c))].sort()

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
        <h3 className="mb-2 text-heading font-display">{kind === 'main' ? 'Main Aahanik' : 'Bonus Rajipo'}</h3>
        <ul className="divide-y divide-hairline rounded-[24px] bg-white px-1 shadow-card">
          {list.map((a, i) =>
            editing === a.id ? (
              <li key={a.id} className="p-2">
                <Form initial={toDraft(a)} categories={categories} saving={pending} onCancel={() => setEditing(null)} onSave={(d) => save(a.id, d)} />
              </li>
            ) : (
              <li key={a.id} className={cn('flex items-center gap-3 px-3 py-2', !a.active && 'opacity-55')}>
                {(() => {
                  const g = (ACTIVITY_GROUPS as readonly string[]).includes(a.group) ? (a.group as ActivityGroup) : 'other'
                  const Icon = GROUP_ICON[g]
                  return (
                    <span
                      aria-hidden
                      className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full"
                      style={{ background: `var(--tone-${g}-soft)`, color: `var(--tone-${g})` }}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                  )
                })()}
                <div className="min-w-0 flex-1">
                  <p className="truncate font-medium">{a.name}</p>
                  <p className="truncate text-caption text-muted-foreground">
                    {GROUP_LABEL[(ACTIVITY_GROUPS as readonly string[]).includes(a.group) ? (a.group as ActivityGroup) : 'other']}, +{a.points}
                    {a.kind === 'bonus' ? `, ${a.category || 'Bonus Rajipo'}` : ''}
                    {a.oneTime ? ', one-time' : ''}
                    {!a.active ? ', hidden' : ''}
                    {a.link ? ', has link' : ''}
                  </p>
                </div>
                <Button color="tertiary" size="sm" aria-label={`Move ${a.name} up`} isDisabled={pending || i === 0} onPress={() => move(a.id, -1)} iconLeading={ArrowUp} />
                <Button color="tertiary" size="sm" aria-label={`Move ${a.name} down`} isDisabled={pending || i === list.length - 1} onPress={() => move(a.id, 1)} iconLeading={ArrowDown} />
                <Button color="tertiary" size="sm" aria-label={`Edit ${a.name}`} onPress={() => setEditing(a.id)} iconLeading={Pencil} />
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
        <h2 className="text-heading font-display">Tasks</h2>
        <p className="mt-1 max-w-[60ch] text-muted-foreground">
          Main tasks fill the progress ring and count for the streak. Changing points affects new ticks only; past days keep what they earned.
        </p>
      </div>
      {section('main')}
      {section('bonus')}
      {editing === 'new' ? (
        <Form initial={blank} categories={categories} saving={pending} onCancel={() => setEditing(null)} onSave={(d) => save('new', d)} />
      ) : (
        <Button color="secondary" className="h-11 gap-2 self-start rounded-full border-hairline" onPress={() => setEditing('new')} iconLeading={Plus}>Add a task</Button>
      )}
    </section>
  )
}
