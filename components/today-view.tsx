'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { Flame, History, ShieldCheck } from 'lucide-react'
import { UserButton } from '@clerk/nextjs'
import { toast } from 'sonner'
import { ProgressRing } from '@/components/progress-ring'
import { SectionCard } from '@/components/home/section-card'
import { TaskButton, type TaskData } from '@/components/home/task-button'
import { Celebration } from '@/components/home/celebration'
import { toggleActivityAction } from '@/app/actions/tracker'
import { ACTIVITY_GROUPS, type ActivityGroup } from '@/lib/constants'
import type { TrackerState } from '@/lib/dal/tracker'
import type { AppConfigData } from '@/db/schema'
import { cn } from '@/lib/utils'

type Day = 'today' | 'previous'

interface Props {
  firstName: string
  initial: TrackerState
  config: AppConfigData
  isStaff: boolean
}

const SHORT: Record<ActivityGroup, string> = { aarti: 'Aarti', mansi: 'Mansi', vanchan: 'Vanchan', pooja: 'Pooja', other: 'Seva' }
const groupOf = (g: string): ActivityGroup => ((ACTIVITY_GROUPS as readonly string[]).includes(g) ? (g as ActivityGroup) : 'other')
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', o)

function greeting(): string {
  const h = new Date().getHours()
  return h < 12 ? 'Good morning' : h < 17 ? 'Good afternoon' : 'Good evening'
}

export function TodayView({ firstName, initial, config, isStaff }: Props) {
  const router = useRouter()
  const [day, setDay] = useState<Day>('today')
  const [doneBy, setDoneBy] = useState(() => ({ today: new Set(initial.done), previous: new Set(initial.previous.done) }))
  const [pointsBy, setPointsBy] = useState({ today: initial.todayPoints, previous: initial.previous.points })
  const [totals, setTotals] = useState({ rajipo: initial.rajipo, streak: initial.streak })
  const [celebrate, setCelebrate] = useState(false)
  const [hello, setHello] = useState('Jai Swaminarayan')
  const inFlight = useRef(new Set<string>())
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fresh server data (new day, or after refresh) replaces local state.
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setDoneBy({ today: new Set(initial.done), previous: new Set(initial.previous.done) })
    setPointsBy({ today: initial.todayPoints, previous: initial.previous.points })
    setTotals({ rajipo: initial.rajipo, streak: initial.streak })
  }
  useEffect(() => {
    setHello(greeting()) // local time only exists in the browser
    return () => {
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
    }
  }, [])

  const prevAvailable = useMemo(() => new Set(initial.previous.available), [initial.previous.available])
  const acts = day === 'today' ? initial.activities : initial.activities.filter((a) => prevAvailable.has(a.id))
  const main = acts.filter((a) => a.kind === 'main')
  const bonus = acts.filter((a) => a.kind === 'bonus')
  const done = doneBy[day]
  const count = main.filter((a) => done.has(a.id)).length
  const mainPossible = main.reduce((n, a) => n + a.points, 0)
  const prevMain = initial.activities.filter((a) => a.kind === 'main' && prevAvailable.has(a.id))
  const prevLeft = prevMain.filter((a) => !doneBy.previous.has(a.id)).length

  const tasks = useMemo(() => {
    const v = config.vanchan ?? {}
    return new Map<string, TaskData>(
      initial.activities.map((a) => {
        const reading = a.id === 'vachnamrut-vanchan' ? v.vachnamrut : a.id === 'swamini-vato-vanchan' ? v.swaminiVato : undefined
        const readingLink = a.id === 'vachnamrut-vanchan' ? v.vachnamrutLink : a.id === 'swamini-vato-vanchan' ? v.swaminiVatoLink : undefined
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const toggle = async (id: string) => {
    const key = `${day}:${id}`
    if (inFlight.current.has(key)) return
    inFlight.current.add(key)
    const d = day
    const on = !doneBy[d].has(id)
    const pts = (initial.activities.find((a) => a.id === id)?.points ?? 0) * (on ? 1 : -1)
    const completesToday = d === 'today' && on && main.some((a) => a.id === id) && count === main.length - 1
    const apply = (add: boolean, delta: number) => {
      setDoneBy((s) => {
        const n = new Set(s[d])
        if (add) n.add(id)
        else n.delete(id)
        return { ...s, [d]: n }
      })
      setPointsBy((p) => ({ ...p, [d]: p[d] + delta }))
      setTotals((t) => ({ ...t, rajipo: t.rajipo + delta }))
    }
    apply(on, pts)
    const res = await toggleActivityAction(id, on, d)
    inFlight.current.delete(key)
    if (res.ok) {
      setPointsBy((p) => ({ ...p, [d]: res.data.todayPoints }))
      setTotals({ rajipo: res.data.rajipo, streak: res.data.streak })
      if (completesToday) setCelebrate(true)
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => router.refresh(), 2500) // let the leaderboard catch up
    } else {
      apply(!on, -pts)
      toast.error(res.error)
    }
  }

  // Up next: the first unfinished tasks of the day, main ones first.
  const upNext = [...main, ...bonus].filter((a) => !done.has(a.id)).slice(0, 8)
  const guru = config.guruImages?.[0] ?? '/mahant-swami.png'
  const dayDate = day === 'today' ? initial.date : initial.previous.date
  const todayLabel = initial.isYesterday ? 'Yesterday' : 'Today'
  const prevLabel = initial.isYesterday ? fmt(initial.previous.date, { weekday: 'short', day: 'numeric' }) : 'Yesterday'

  const sections = (list: typeof main) =>
    ACTIVITY_GROUPS.map((g) => {
      const items = list.filter((a) => groupOf(a.group) === g)
      if (!items.length) return null
      return (
        <SectionCard key={`${day}-${list === main ? 'm' : 'b'}-${g}`} group={g} done={items.filter((a) => done.has(a.id)).length} total={items.length}>
          {items.map((a) => (
            <TaskButton
              key={a.id}
              task={tasks.get(a.id)!}
              done={done.has(a.id)}
              streak={day === 'today' ? (initial.streaks[a.id] ?? 0) : 0}
              onToggle={() => toggle(a.id)}
            />
          ))}
        </SectionCard>
      )
    })

  return (
    <div className="pb-6">
      <section className="bg-[linear-gradient(180deg,#ffd9c4_0%,#ffeadf_50%,var(--surface)_100%)] px-4 pb-5 pt-[calc(env(safe-area-inset-top)+16px)] sm:pt-6">
        <div className="flex items-center gap-3">
          <Image src={guru} alt="Mahant Swami Maharaj" width={44} height={44} unoptimized className="h-11 w-11 shrink-0 rounded-full object-cover ring-2 ring-white" priority />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[15px] font-medium">
              {hello}, {firstName}
            </p>
            <p className="text-[13px] text-ink/55">{fmt(initial.date, { weekday: 'long', day: 'numeric', month: 'short' })}</p>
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

        {/* The main card: today's progress and today's Rajipo, once. */}
        <section aria-label="Today’s progress" className="mt-5 rounded-[28px] bg-white p-5 shadow-[0_1px_2px_rgba(31,25,21,0.05),0_12px_32px_-20px_rgba(31,25,21,0.35)]">
          <div className="flex items-center gap-5">
            <ProgressRing value={main.length ? count / main.length : 0} size={112} stroke={11} track="var(--surface)">
              <span className="text-center leading-none">
                <span className="block text-[26px] font-semibold tabular-nums">{count}</span>
                <span className="text-[12px] text-muted-foreground">of {main.length}</span>
              </span>
            </ProgressRing>
            <div className="min-w-0 flex-1">
              <p className="text-[14px] text-muted-foreground">{day === 'today' ? 'Today’s progress' : `Progress on ${fmt(dayDate, { weekday: 'long' })}`}</p>
              <p className="mt-1 flex items-baseline gap-1.5">
                <span className="text-[44px] font-medium leading-none tracking-[-0.03em] tabular-nums">{pointsBy[day]}</span>
                <span className="text-[15px] text-muted-foreground">Rajipo</span>
              </p>
              <p className="mt-2 text-[14px] text-muted-foreground">
                {count === main.length ? 'All Aahanik done' : `${main.length - count} Aahanik left`}
              </p>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between border-t border-hairline pt-3 text-[13px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 text-kesar" />
              <span className="font-semibold text-ink tabular-nums">{totals.streak}</span> day streak
            </span>
            <span>Saves as you tap</span>
          </div>
        </section>
      </section>

      <div className="flex flex-col gap-3 px-4">
        <div className="mt-2 flex items-center justify-between gap-3 px-1">
          <h2 className="text-[20px] font-bold">{day === 'today' ? 'Today’s Aahanik' : `Aahanik on ${fmt(dayDate, { weekday: 'long' })}`}</h2>
          {/* A small, secondary way to fill in the day before. */}
          {day === 'today' ? (
            <button
              type="button"
              onClick={() => setDay('previous')}
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-full bg-white px-3 text-[13px] font-medium text-ink-soft shadow-[0_1px_2px_rgba(31,25,21,0.06)]"
            >
              <History className="h-3.5 w-3.5" />
              {prevLabel}
              {prevLeft > 0 && <span className="rounded-full bg-kesar/10 px-1.5 text-[11px] font-semibold tabular-nums text-kesar-deep">{prevLeft} left</span>}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setDay('today')}
              className="inline-flex h-8 shrink-0 items-center rounded-full bg-ink px-3 text-[13px] font-medium text-white"
            >
              Back to {todayLabel.toLowerCase()}
            </button>
          )}
        </div>
        {day === 'previous' && (
          <p className="-mt-1 px-1 text-[13px] text-muted-foreground">
            Forgot something on {fmt(dayDate, { weekday: 'long', day: 'numeric', month: 'short' })}? Tick it here to keep your streak.
          </p>
        )}

        {/* Up next: small, scrollable chips; tap to tick. */}
        {upNext.length > 0 && (
          <ul aria-label="Up next" className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {upNext.map((a) => (
              <li key={a.id} className="shrink-0">
                <button
                  type="button"
                  onClick={() => toggle(a.id)}
                  className="flex h-11 items-center gap-2 rounded-full bg-white pl-2 pr-4 text-[14px] font-medium shadow-[0_1px_2px_rgba(31,25,21,0.06)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.96]"
                >
                  <span className="h-6 w-6 rounded-full ring-1 ring-inset ring-[#d9d0c9]" aria-hidden />
                  {a.name}
                  <span className="text-[12px] text-muted-foreground">{a.kind === 'bonus' ? 'Bonus' : SHORT[groupOf(a.group)]}</span>
                </button>
              </li>
            ))}
          </ul>
        )}

        {sections(main)}

        {bonus.length > 0 && (
          <>
            <div className="mt-4 px-1">
              <h2 className="text-[20px] font-bold">Bonus Rajipo</h2>
              <p className="text-[13px] text-muted-foreground">Extra seva and smaran. Adds Rajipo, not part of your streak.</p>
            </div>
            {sections(bonus)}
          </>
        )}
      </div>

      {celebrate && <Celebration total={main.length} streak={totals.streak} onClose={() => setCelebrate(false)} />}
    </div>
  )
}
