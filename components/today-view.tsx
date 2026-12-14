'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronDown, Clock, Flame, Gem, Plus, Sparkles } from 'lucide-react'
import { toast } from 'sonner'
import { ProgressRing } from '@/components/progress-ring'
import { TaskGroup } from '@/components/home/task-group'
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible'
import { WeekStrip } from '@/components/home/week-strip'
import { TaskRow, type RowData } from '@/components/home/task-row'
import { Celebration } from '@/components/home/celebration'
import { BadgeStrip } from '@/components/badge-strip'
import { toggleActivityAction } from '@/app/actions/tracker'
import { ACTIVITY_GROUPS, GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import type { TrackerState } from '@/lib/dal/tracker'
import type { AppConfigData } from '@/db/schema'
import { cn } from '@/lib/utils'

interface Props {
  firstName: string
  initial: TrackerState
  config: AppConfigData
  motivation: string | null
}

const groupOf = (g: string): ActivityGroup => ((ACTIVITY_GROUPS as readonly string[]).includes(g) ? (g as ActivityGroup) : 'other')
const BONUS_KEY = 'aahanik-bonus-open'

export function TodayView({ firstName, initial, config, motivation }: Props) {
  const router = useRouter()
  const [done, setDone] = useState(() => new Set(initial.done))
  const [stats, setStats] = useState({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  const [celebrate, setCelebrate] = useState(false)
  const [bonusOpen, setBonusOpen] = useState(true)
  const inFlight = useRef(new Set<string>())
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fresh server data (new day, or after refresh) replaces local state.
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setDone(new Set(initial.done))
    setStats({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  }
  useEffect(() => {
    if (window.localStorage.getItem(BONUS_KEY) === '0') setBonusOpen(false)
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
    }
  }, [])

  const main = initial.activities.filter((a) => a.kind === 'main')
  const bonus = initial.activities.filter((a) => a.kind === 'bonus')
  const points = new Map(initial.activities.map((a) => [a.id, a.points]))

  const rows = useMemo(() => {
    const v = config.vanchan ?? {}
    return new Map<string, RowData>(
      initial.activities.map((a) => {
        const reading = a.id === 'vachnamrut-vanchan' ? v.vachnamrut : a.id === 'swamini-vato-vanchan' ? v.swaminiVato : undefined
        const readingLink = a.id === 'vachnamrut-vanchan' ? v.vachnamrutLink : a.id === 'swamini-vato-vanchan' ? v.swaminiVatoLink : undefined
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, endDate: a.endDate, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const mainDone = main.map((a) => done.has(a.id))
  const count = mainDone.filter(Boolean).length
  const left = main.length - count
  const next = main.find((a) => !done.has(a.id))
  const bonusCount = bonus.filter((a) => done.has(a.id)).length

  const flip = (id: string, on: boolean) =>
    setDone((s) => {
      const n = new Set(s)
      if (on) n.add(id)
      else n.delete(id)
      return n
    })

  const toggle = async (id: string) => {
    if (inFlight.current.has(id)) return
    inFlight.current.add(id)
    const on = !done.has(id)
    const pts = (points.get(id) ?? 0) * (on ? 1 : -1)
    const completesDay = on && main.some((a) => a.id === id) && left === 1
    flip(id, on)
    setStats((s) => ({ ...s, todayPoints: s.todayPoints + pts, rajipo: s.rajipo + pts }))
    const res = await toggleActivityAction(id, on)
    inFlight.current.delete(id)
    if (res.ok) {
      setStats(res.data)
      if (completesDay) setCelebrate(true)
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => router.refresh(), 2500) // let the leaderboard catch up
    } else {
      flip(id, !on)
      setStats((s) => ({ ...s, todayPoints: s.todayPoints - pts, rajipo: s.rajipo - pts }))
      toast.error(res.error)
    }
  }

  const week = initial.week.map((d, i) => (i === initial.week.length - 1 ? { ...d, done: count } : d))
  const guru = config.guruImages?.[0] ?? '/mahant-swami.png'

  const groups = (list: typeof main) =>
    ACTIVITY_GROUPS.map((g) => {
      const items = list.filter((a) => groupOf(a.group) === g)
      if (!items.length) return null
      return (
        <TaskGroup key={g} group={g} done={items.filter((a) => done.has(a.id)).length} total={items.length}>
          {items.map((a) => (
            <TaskRow key={a.id} task={rows.get(a.id)!} done={done.has(a.id)} streak={initial.streaks[a.id] ?? 0} onToggle={() => toggle(a.id)} />
          ))}
        </TaskGroup>
      )
    })

  return (
    <div className="px-4 pb-6 pt-5">
      <header className="flex items-center gap-3">
        <Image src={guru} alt="Mahant Swami Maharaj" width={44} height={44} unoptimized className="h-11 w-11 shrink-0 rounded-full object-cover" priority />
        <div className="min-w-0">
          <p className="text-[14px] text-muted-foreground">
            {new Date(`${initial.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })}
          </p>
          <h1 className="truncate text-[24px] leading-tight">Jai Swaminarayan, {firstName}</h1>
        </div>
      </header>

      {initial.isYesterday && (
        <p className="mt-4 flex items-start gap-2 rounded-xl bg-surface px-3 py-2.5 text-[14px] text-ink-soft">
          <Clock className="mt-0.5 h-4 w-4 shrink-0" />
          It’s before 6 AM, so you’re still filling in yesterday’s Aahanik.
        </p>
      )}

      {/* The 30%: one ink card carries today's progress. */}
      <section aria-label="Today’s progress" className="relative mt-5 overflow-hidden rounded-[28px] bg-ink p-5 text-white shadow-[0_20px_40px_-24px_rgba(31,25,21,0.6)]">
        <div aria-hidden className="pointer-events-none absolute -left-16 -top-20 h-64 w-64 rounded-full bg-kesar/25 blur-3xl" />
        <div className="relative flex items-center gap-5">
          <ProgressRing value={main.length ? count / main.length : 0} size={128} stroke={12}>
            <span className="text-center leading-none">
              <span className="block font-display text-[34px] font-extrabold tabular-nums">{count}</span>
              <span className="text-[12px] text-white/55">of {main.length}</span>
            </span>
          </ProgressRing>
          <div className="min-w-0 flex-1">
            <span className="inline-flex rounded-full bg-white/10 px-2.5 py-1 text-[12px] font-medium text-white/80">
              {main.length ? Math.round((count / main.length) * 100) : 0}% complete
            </span>
            <p className="mt-2 font-display text-[24px] font-extrabold leading-[1.1]">
              {left === 0 ? 'All done today' : count === 0 ? 'Begin today’s Aahanik' : `${left} left today`}
            </p>
            <p className="mt-1 text-[14px] text-white/60">{left === 0 ? 'Your streak is safe.' : 'Finish all to keep your streak.'}</p>
          </div>
        </div>

        <dl className="relative mt-5 grid grid-cols-3 gap-2">
          {[
            { icon: <Flame className="h-4 w-4 text-kesar" />, value: String(stats.streak), label: 'Day streak' },
            { icon: <Gem className="h-4 w-4 text-white/70" />, value: stats.rajipo.toLocaleString('en-IN'), label: 'Rajipo' },
            { icon: <Plus className="h-4 w-4 text-white/70" />, value: String(stats.todayPoints), label: 'Today' },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white/[0.06] px-3 py-2.5 ring-1 ring-white/[0.06]">
              {s.icon}
              <dd className="mt-1.5 font-display text-[19px] font-extrabold tabular-nums leading-none">{s.value}</dd>
              <dt className="mt-1 text-[12px] text-white/55">{s.label}</dt>
            </div>
          ))}
        </dl>

        <div className="relative mt-4">
          <WeekStrip week={week} total={main.length} />
        </div>

        {next && (
          <a
            href={`#t-${next.id}`}
            className="relative mt-4 flex h-12 items-center justify-between rounded-2xl bg-white px-4 text-[15px] text-ink transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.98]"
          >
            <span className="truncate">
              <span className="text-ink/55">Continue with </span>
              <span className="font-semibold">{next.name}</span>
            </span>
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-kesar text-white">
              <ArrowRight className="h-4 w-4" />
            </span>
          </a>
        )}
      </section>

      {(motivation || config.dailyQuote) && (
        <figure className="mt-4 flex gap-3 rounded-2xl bg-surface px-4 py-3.5">
          <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-kesar" />
          <blockquote className="text-[15px] leading-relaxed text-ink-soft">{motivation || config.dailyQuote}</blockquote>
        </figure>
      )}

      <section aria-label="Today’s Aahanik" className="mt-7">
        <div className="mb-3 flex items-baseline justify-between">
          <h2 className="text-[22px] font-extrabold">Today’s Aahanik</h2>
          <span className="text-[14px] tabular-nums text-muted-foreground">
            {count} of {main.length}
          </span>
        </div>
        <div className="flex flex-col gap-3">{groups(main)}</div>
      </section>

      {bonus.length > 0 && (
        <Collapsible
          open={bonusOpen}
          onOpenChange={(o) => {
            setBonusOpen(o)
            window.localStorage.setItem(BONUS_KEY, o ? '1' : '0')
          }}
          className="mt-8"
        >
          <CollapsibleTrigger className="flex w-full items-center gap-3 rounded-2xl bg-surface p-4 text-left">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-kesar shadow-sm">
              <Sparkles className="h-5 w-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="block text-[18px] font-extrabold leading-tight">Bonus Rajipo</span>
              <span className="text-[13px] text-muted-foreground">Extra seva and smaran. Not part of your streak.</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 text-[13px] font-semibold tabular-nums text-muted-foreground">
              {bonusCount}/{bonus.length}
              <ChevronDown className={cn('h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)]', bonusOpen && 'rotate-180')} />
            </span>
          </CollapsibleTrigger>
          <CollapsibleContent className="mt-3 flex flex-col gap-3">{groups(bonus)}</CollapsibleContent>
        </Collapsible>
      )}

      <BadgeStrip rajipo={stats.rajipo} stages={config.achievementStages ?? []} />

      {celebrate && <Celebration total={main.length} streak={stats.streak} onClose={() => setCelebrate(false)} />}
    </div>
  )
}
