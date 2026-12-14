'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ArrowRight, ChevronDown, Clock, Flame } from 'lucide-react'
import { toast } from 'sonner'
import { Mala } from '@/components/mala'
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
      const n = items.filter((a) => done.has(a.id)).length
      return (
        <div key={g} className="mt-4">
          <div className="mb-1.5 flex items-baseline justify-between px-1">
            <h3 className="text-[15px] font-extrabold text-ink-soft">{GROUP_LABEL[g]}</h3>
            <span className="text-[13px] tabular-nums text-muted-foreground">
              {n} of {items.length}
            </span>
          </div>
          <ul className="divide-y divide-hairline overflow-hidden rounded-2xl border border-hairline bg-white">
            {items.map((a) => (
              <TaskRow key={a.id} task={rows.get(a.id)!} done={done.has(a.id)} streak={initial.streaks[a.id] ?? 0} onToggle={() => toggle(a.id)} />
            ))}
          </ul>
        </div>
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
      <section aria-label="Today’s progress" className="mt-5 rounded-3xl bg-ink p-5 text-white">
        <div className="flex items-center gap-5">
          <Mala done={mainDone} size={124} tone="ink">
            <span className="text-center leading-none">
              <span className="block font-display text-[30px] font-extrabold tabular-nums">{count}</span>
              <span className="text-[12px] text-white/60">of {main.length}</span>
            </span>
          </Mala>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[22px] font-extrabold leading-tight">
              {left === 0 ? 'All done today' : count === 0 ? 'Begin today’s Aahanik' : `${left} left today`}
            </p>
            <dl className="mt-2 space-y-1 text-[14px] text-white/70">
              <div className="flex items-center gap-1.5">
                <Flame className="h-3.5 w-3.5 text-kesar" />
                <dt className="sr-only">Streak</dt>
                <dd>
                  <span className="font-semibold text-white">{stats.streak}</span> day streak
                </dd>
              </div>
              <div>
                <dt className="sr-only">Rajipo</dt>
                <dd>
                  <span className="font-semibold text-white">{stats.rajipo.toLocaleString('en-IN')}</span> Rajipo
                  <span className="text-white/50"> (+{stats.todayPoints} today)</span>
                </dd>
              </div>
            </dl>
          </div>
        </div>

        <div className="mt-5 border-t border-white/10 pt-4">
          <WeekStrip week={week} total={main.length} />
        </div>

        {next && (
          <a
            href={`#t-${next.id}`}
            className="mt-4 flex h-12 items-center justify-between rounded-xl bg-white/[0.07] px-4 text-[15px] transition-colors duration-150 hover:bg-white/10 active:bg-white/15"
          >
            <span className="truncate">
              <span className="text-white/60">Continue with </span>
              <span className="font-semibold">{next.name}</span>
            </span>
            <ArrowRight className="h-4 w-4 shrink-0 text-kesar" />
          </a>
        )}
      </section>

      {(motivation || config.dailyQuote) && (
        <blockquote className="mt-5 border-l-2 border-hairline pl-4 text-[15px] italic leading-relaxed text-ink-soft">{motivation || config.dailyQuote}</blockquote>
      )}

      <section aria-label="Today’s Aahanik" className="mt-7">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[22px] font-extrabold">Today’s Aahanik</h2>
          <span className="text-[14px] tabular-nums text-muted-foreground">
            {count} of {main.length}
          </span>
        </div>
        {groups(main)}
      </section>

      {bonus.length > 0 && (
        <section aria-label="Bonus Rajipo" className="mt-8">
          <button
            type="button"
            onClick={() => {
              setBonusOpen((o) => {
                window.localStorage.setItem(BONUS_KEY, o ? '0' : '1')
                return !o
              })
            }}
            aria-expanded={bonusOpen}
            className="flex w-full items-baseline justify-between text-left"
          >
            <span>
              <span className="block text-[22px] font-extrabold">Bonus Rajipo</span>
              <span className="text-[14px] text-muted-foreground">Extra seva and smaran. Adds Rajipo, not part of your streak.</span>
            </span>
            <span className="flex shrink-0 items-center gap-1 pl-3 text-[14px] tabular-nums text-muted-foreground">
              {bonusCount} of {bonus.length}
              <ChevronDown className={cn('h-4 w-4 transition-transform duration-200 ease-[var(--ease-out)]', bonusOpen && 'rotate-180')} />
            </span>
          </button>
          {bonusOpen && groups(bonus)}
        </section>
      )}

      <BadgeStrip rajipo={stats.rajipo} stages={config.achievementStages ?? []} />

      {celebrate && <Celebration total={main.length} streak={stats.streak} onClose={() => setCelebrate(false)} />}
    </div>
  )
}
