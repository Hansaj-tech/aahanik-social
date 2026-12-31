'use client'

import { useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { AartiIcon, ArrowDown, ArrowUp, MansiIcon, OtherIcon, Pencil, PoojaIcon, Plus, VanchanIcon, X } from '@/components/icons'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { Input } from '@/components/base/input/input'
import { Toggle } from '@/components/base/toggle/toggle'
import { Select } from '@/components/base/select/select'
import { createActivityAction, moveActivityAction, updateActivityAction, updateBonusCategoriesAction } from '@/app/actions/admin'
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
      className="flex flex-col gap-3 rounded-2xl border border-hairline bg-background p-4"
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
          items={[{ id: 'main', label: "Main Aahanik (counts for a Super day)" }, { id: 'bonus', label: "Bonus Rajipo" }]}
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
          <Select
            label="Category"
            selectedKey={d.category || 'none'}
            onSelectionChange={(key) => set('category', String(key) === 'none' ? '' : String(key))}
            items={[{ id: 'none', label: 'Bonus Rajipo (default)' }, ...categories.map((c) => ({ id: c, label: c }))]}
            hint={categories.length === 0 ? 'Add a category above to group bonus tasks under their own heading.' : undefined}
          >
            {(item) => <Select.Item id={item.id}>{item.label}</Select.Item>}
          </Select>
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

function CategoryManager({ categories }: { categories: string[] }) {
  const router = useRouter()
  const [adding, setAdding] = useState(false)
  const [name, setName] = useState('')
  const [pending, start] = useTransition()

  const save = (next: string[]) =>
    start(async () => {
      const res = await updateBonusCategoriesAction(next)
      if (res.ok) router.refresh()
      else toast.error(res.error)
    })

  const add = () => {
    const trimmed = name.trim()
    if (!trimmed || categories.includes(trimmed)) {
      setAdding(false)
      setName('')
      return
    }
    save([...categories, trimmed])
    setAdding(false)
    setName('')
  }

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {categories.map((c) => (
        <span key={c} className="flex items-center gap-1 rounded-full border border-hairline py-1 pl-2.5 pr-1 text-caption text-ink">
          {c}
          <button
            type="button"
            aria-label={`Remove category ${c}`}
            disabled={pending}
            onClick={() => save(categories.filter((x) => x !== c))}
            className="flex h-5 w-5 items-center justify-center rounded-full text-muted-foreground hover:bg-surface"
          >
            <X className="h-3 w-3" />
          </button>
        </span>
      ))}
      {adding ? (
        <form
          className="flex items-center gap-1.5"
          onSubmit={(e) => {
            e.preventDefault()
            add()
          }}
        >
          <Input aria-label="New category name" value={name} onChange={setName} placeholder="e.g. Seva" maxLength={40} autoFocus />
          <Button type="submit" size="sm" isDisabled={pending || !name.trim()}>Add</Button>
          <Button type="button" color="tertiary" size="sm" onPress={() => { setAdding(false); setName('') }}>Cancel</Button>
        </form>
      ) : (
        <Button color="secondary" size="sm" className="gap-1 rounded-full border-hairline" onPress={() => setAdding(true)} iconLeading={Plus}>
          Add category
        </Button>
      )}
    </div>
  )
}

export function ActivitiesEditor({ activities, categories }: { activities: AdminActivity[]; categories: string[] }) {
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
        <h3 className="mb-2 text-heading font-display">{kind === 'main' ? 'Main Aahanik' : 'Bonus Rajipo'}</h3>
        <ul className="divide-y divide-hairline rounded-[24px] bg-background px-1 shadow-card">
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
          Main tasks fill the progress bar, and doing all of them makes a Super day. Any tick keeps the streak. Changing points affects new ticks only; past days keep what they earned.
        </p>
        <div className="mt-3">
          <CategoryManager categories={categories} />
        </div>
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
