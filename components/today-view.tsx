'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { CalendarCheck, Clock, Flame, ShieldCheck, Trophy } from 'lucide-react'
import { UserButton } from '@clerk/nextjs'
import { toast } from 'sonner'
import { WeekArc } from '@/components/home/week-arc'
import { RajipoCard } from '@/components/home/rajipo-card'
import { TaskRow, type RowData } from '@/components/home/task-row'
import { TaskGroup } from '@/components/home/task-group'
import { Celebration } from '@/components/home/celebration'
import { toggleActivityAction } from '@/app/actions/tracker'
import { ACTIVITY_GROUPS, type ActivityGroup } from '@/lib/constants'
import { addDays } from '@/lib/policy'
import type { TrackerState } from '@/lib/dal/tracker'
import type { AppConfigData } from '@/db/schema'
import { cn } from '@/lib/utils'

interface Props {
  firstName: string
  initial: TrackerState
  config: AppConfigData
  motivation: string | null
  isStaff: boolean
  rank: { rank: number; kshetra: string } | null
}

const groupOf = (g: string): ActivityGroup => ((ACTIVITY_GROUPS as readonly string[]).includes(g) ? (g as ActivityGroup) : 'other')

function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function TodayView({ firstName, initial, config, motivation, isStaff, rank }: Props) {
  const router = useRouter()
  const [done, setDone] = useState(() => new Set(initial.done))
  const [stats, setStats] = useState({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  const [tab, setTab] = useState<'main' | 'bonus'>('main')
  const [celebrate, setCelebrate] = useState(false)
  const [hello, setHello] = useState('Jai Swaminarayan')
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
    setHello(greeting()) // local time only exists in the browser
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

  const count = main.filter((a) => done.has(a.id)).length
  const mainToday = main.filter((a) => done.has(a.id)).reduce((n, a) => n + a.points, 0)
  const mainPossible = main.reduce((n, a) => n + a.points, 0)
  const bonusToday = Math.max(0, stats.todayPoints - mainToday)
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
    const completesDay = on && main.some((a) => a.id === id) && count === main.length - 1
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

  // Week data with today's local ticks applied.
  const week = initial.week.map((d) => (d.date === initial.date ? { ...d, done: count } : d))
  const todayIdx = (new Date(`${initial.date}T12:00:00`).getDay() + 6) % 7
  const monday = addDays(initial.date, -todayIdx)
  const fullDays = week.filter((d) => d.date >= monday && d.done >= main.length && main.length > 0).length
  const title = fullDays === 0 ? 'A fresh week' : fullDays === todayIdx + 1 ? 'A devoted week' : 'A steady week'
  const guru = config.guruImages?.[0] ?? '/mahant-swami.png'
  const list = tab === 'main' ? main : bonus

  return (
    <div className="pb-6">
      {/* Atmosphere: a soft kesar wash that fades into the page. */}
      <section className="bg-[linear-gradient(180deg,#ffd2b8_0%,#ffe6d7_45%,var(--surface)_100%)] px-4 pb-4 pt-[calc(env(safe-area-inset-top)+16px)] sm:pt-6">
        <div className="flex items-center gap-3">
          <Image src={guru} alt="Mahant Swami Maharaj" width={44} height={44} unoptimized className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white" priority />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium">
              {hello}, {firstName}
            </p>
            <p className="text-[13px] text-ink/55">
              {new Date(`${initial.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short' })}
            </p>
          </div>
          {isStaff && (
            <Link href="/admin" aria-label="Admin" className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 text-ink-soft backdrop-blur sm:hidden">
              <ShieldCheck className="h-[18px] w-[18px]" />
            </Link>
          )}
          <span className="flex h-10 w-10 items-center justify-center rounded-full bg-white/70 backdrop-blur sm:hidden">
            <UserButton />
          </span>
        </div>

        <div className="mt-6 text-center">
          <p className="text-[13px] text-ink/55">Aahanik rhythm</p>
          <h1 className="mt-1 text-[34px] font-semibold leading-tight tracking-[-0.01em]">{title}</h1>
        </div>
        <div className="mt-3">
          <WeekArc date={initial.date} week={week} total={main.length} />
        </div>

        {initial.isYesterday && (
          <p className="mt-2 flex items-start gap-2 rounded-2xl bg-white/70 px-3 py-2.5 text-[14px] text-ink-soft backdrop-blur">
            <Clock className="mt-0.5 h-4 w-4 shrink-0" />
            It’s before 6 AM, so you’re still filling in yesterday’s Aahanik.
          </p>
        )}

        <dl className="mt-3 grid grid-cols-3 gap-2">
          {[
            { icon: Flame, label: 'Streak', value: `${stats.streak}`, unit: stats.streak === 1 ? 'day' : 'days' },
            { icon: CalendarCheck, label: 'This week', value: `${fullDays}/${todayIdx + 1}`, unit: 'days' },
            { icon: Trophy, label: rank ? `Rank in ${rank.kshetra}` : 'Rank', value: rank ? `#${rank.rank}` : '–', unit: '' },
          ].map((s) => (
            <div key={s.label} className="rounded-2xl bg-white px-3 py-2.5 text-center shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
              <dt className="flex items-center justify-center gap-1 truncate text-[12px] text-muted-foreground">
                <s.icon className="h-3 w-3" />
                {s.label}
              </dt>
              <dd className="mt-0.5 text-[17px] font-semibold tabular-nums">
                {s.value}
                {s.unit && <span className="ml-1 text-[13px] font-normal text-muted-foreground">{s.unit}</span>}
              </dd>
            </div>
          ))}
        </dl>
      </section>

      <div className="flex flex-col gap-3 px-4">
        <RajipoCard
          rajipo={stats.rajipo}
          today={stats.todayPoints}
          mainToday={mainToday}
          mainPossible={mainPossible}
          bonusToday={bonusToday}
          stages={config.achievementStages ?? []}
        />

        {(motivation || config.dailyQuote) && (
          <p className="px-1 text-center text-[14px] italic leading-relaxed text-ink/60">“{motivation || config.dailyQuote}”</p>
        )}

        <h2 className="mt-4 px-1 text-[20px] font-bold">Today’s Aahanik</h2>

        {/* Segmented control */}
        <div role="tablist" aria-label="Task list" className="grid grid-cols-2 rounded-full bg-[#ebe7e3] p-1">
          {(
            [
              { id: 'main', label: 'Aahanik', meta: `${count}/${main.length}` },
              { id: 'bonus', label: 'Bonus Rajipo', meta: `${bonusCount}/${bonus.length}` },
            ] as const
          ).map((t) => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
              className={cn(
                'flex h-10 items-center justify-center gap-1.5 rounded-full text-[14px] font-medium transition-[background-color,color,box-shadow] duration-200 ease-[var(--ease-out)]',
                tab === t.id ? 'bg-white text-ink shadow-[0_1px_3px_rgba(31,25,21,0.12)]' : 'text-ink/55',
              )}
            >
              {t.label}
              <span className="text-[12px] tabular-nums opacity-60">{t.meta}</span>
            </button>
          ))}
        </div>

        {tab === 'main' ? (
          <div className="rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
            <div className="flex items-end justify-between">
              <div>
                <p className="text-[15px] font-semibold">Today’s progress</p>
                <p className="text-[13px] text-muted-foreground">
                  {count === main.length ? 'Complete. Jai Swaminarayan.' : `${main.length - count} tasks left`}
                </p>
              </div>
              <p className="text-[30px] font-medium leading-none tabular-nums">
                {count}
                <span className="text-[18px] text-muted-foreground">/{main.length}</span>
              </p>
            </div>
            <div className="mt-3 h-2.5 overflow-hidden rounded-full bg-surface" aria-hidden>
              <div
                className="h-full origin-left rounded-full bg-gradient-to-r from-[#ffb489] to-kesar transition-transform duration-500 ease-[var(--ease-out)]"
                style={{ transform: `scaleX(${main.length ? count / main.length : 0})` }}
              />
            </div>
          </div>
        ) : (
          <p className="px-1 text-[14px] text-muted-foreground">Extra seva and smaran. These add Rajipo but don’t count toward your streak.</p>
        )}

        {ACTIVITY_GROUPS.map((g) => {
          const items = list.filter((a) => groupOf(a.group) === g)
          if (!items.length) return null
          return (
            <TaskGroup key={`${tab}-${g}`} group={g} done={items.filter((a) => done.has(a.id)).length} total={items.length}>
              {items.map((a) => (
                <TaskRow key={a.id} task={rows.get(a.id)!} done={done.has(a.id)} streak={initial.streaks[a.id] ?? 0} onToggle={() => toggle(a.id)} />
              ))}
            </TaskGroup>
          )
        })}
      </div>

      {celebrate && <Celebration total={main.length} streak={stats.streak} onClose={() => setCelebrate(false)} />}
    </div>
  )
}
