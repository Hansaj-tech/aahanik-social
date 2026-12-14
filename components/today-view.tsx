'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { ChevronRight, Clock, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Mala } from '@/components/mala'
import { StatChips } from '@/components/home/stat-chips'
import { WeekStrip } from '@/components/home/week-strip'
import { TaskTile, type TileData } from '@/components/home/task-tile'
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

export function TodayView({ firstName, initial, config, motivation }: Props) {
  const router = useRouter()
  const [done, setDone] = useState(() => new Set(initial.done))
  const [stats, setStats] = useState({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  const [celebrate, setCelebrate] = useState(false)
  const inFlight = useRef(new Set<string>())
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // Fresh server data (new day, or after refresh) replaces local state.
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setDone(new Set(initial.done))
    setStats({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  }
  useEffect(() => () => {
    if (refreshTimer.current) clearTimeout(refreshTimer.current)
  }, [])

  const main = initial.activities.filter((a) => a.kind === 'main')
  const bonus = initial.activities.filter((a) => a.kind === 'bonus')
  const points = new Map(initial.activities.map((a) => [a.id, a.points]))

  const tiles = useMemo(() => {
    const v = config.vanchan ?? {}
    return new Map<string, TileData>(
      initial.activities.map((a) => {
        const reading = a.id === 'vachnamrut-vanchan' ? v.vachnamrut : a.id === 'swamini-vato-vanchan' ? v.swaminiVato : undefined
        const readingLink = a.id === 'vachnamrut-vanchan' ? v.vachnamrutLink : a.id === 'swamini-vato-vanchan' ? v.swaminiVatoLink : undefined
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, endDate: a.endDate, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const mainDone = main.map((a) => done.has(a.id))
  const count = mainDone.filter(Boolean).length
  const next = main.find((a) => !done.has(a.id))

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
    const isMain = main.some((a) => a.id === id)
    const completesDay = on && isMain && count === main.length - 1
    flip(id, on)
    setStats((s) => ({ ...s, todayPoints: s.todayPoints + pts, rajipo: s.rajipo + pts }))
    const res = await toggleActivityAction(id, on)
    inFlight.current.delete(id)
    if (res.ok) {
      setStats(res.data)
      if (completesDay) setCelebrate(true)
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => router.refresh(), 2500) // let the league catch up
    } else {
      flip(id, !on)
      setStats((s) => ({ ...s, todayPoints: s.todayPoints - pts, rajipo: s.rajipo - pts }))
      toast.error(res.error)
    }
  }

  // Today's row in the week strip follows local ticks.
  const week = initial.week.map((d, i) => (i === initial.week.length - 1 ? { ...d, done: count } : d))
  const guru = config.guruImages?.[0] ?? '/mahant-swami.png'

  const section = (list: typeof main, tone: 'main' | 'bonus') =>
    ACTIVITY_GROUPS.map((g) => {
      const items = list.filter((a) => groupOf(a.group) === g)
      if (!items.length) return null
      const n = items.filter((a) => done.has(a.id)).length
      return (
        <div key={`${tone}-${g}`} className="mt-5">
          <div className="mb-2 flex items-center gap-3">
            <h3 className="text-[18px] font-extrabold">{GROUP_LABEL[g]}</h3>
            <div className="h-2 flex-1 overflow-hidden rounded-full bg-muted" aria-hidden>
              <div
                className="h-full origin-left rounded-full bg-genda transition-transform duration-200 ease-[var(--ease-out)]"
                style={{ transform: `scaleX(${n / items.length})` }}
              />
            </div>
            <span className="text-[14px] font-semibold tabular-nums text-muted-foreground">
              {n}/{items.length}
            </span>
          </div>
          <ul className="grid grid-cols-2 gap-2.5">
            {items.map((a) => (
              <TaskTile key={a.id} task={tiles.get(a.id)!} done={done.has(a.id)} streak={initial.streaks[a.id] ?? 0} onToggle={() => toggle(a.id)} />
            ))}
          </ul>
        </div>
      )
    })

  return (
    <div className="px-4 pb-4 pt-5">
      <div className="flex items-center gap-3">
        <Image src={guru} alt="Mahant Swami Maharaj" width={48} height={48} unoptimized className="h-12 w-12 shrink-0 rounded-full object-cover ring-2 ring-genda" priority />
        <div className="min-w-0">
          <p className="text-[14px] text-muted-foreground">
            Jai Swaminarayan,{' '}
            {new Date(`${initial.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'short' })}
          </p>
          <h1 className="truncate text-[28px] leading-tight">{firstName}</h1>
        </div>
      </div>

      {initial.isYesterday && (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-genda-soft px-3 py-2.5 text-[15px]">
          <Clock className="mt-0.5 h-4 w-4 shrink-0 text-kesar-deep" />
          It’s before 6 AM, so you’re still filling in yesterday’s Aahanik.
        </p>
      )}

      <div className="mt-4">
        <StatChips streak={stats.streak} rajipo={stats.rajipo} today={stats.todayPoints} />
      </div>

      <div className="mt-4 rounded-3xl border-2 border-stone p-4">
        <WeekStrip week={week} total={main.length} />
        <div className="mt-4 flex items-center gap-4">
          <Mala done={mainDone} size={132}>
            <span className="text-center leading-none">
              <span className="block font-display text-[30px] font-extrabold">{count}</span>
              <span className="text-[13px] text-muted-foreground">of {main.length}</span>
            </span>
          </Mala>
          <div className="min-w-0 flex-1">
            <p className="font-display text-[20px] font-extrabold leading-tight">
              {count === main.length ? 'Aahanik complete' : count === 0 ? 'Start your Aahanik' : `${main.length - count} left today`}
            </p>
            <p className="mt-1 text-[14px] text-muted-foreground">
              {count === main.length ? 'Earn more with Bonus Rajipo below.' : 'Finish all to keep your streak going.'}
            </p>
          </div>
        </div>
        {next && (
          <a
            href={`#t-${next.id}`}
            style={{ ['--lip' as string]: 'var(--kesar-deep)' }}
            className="press mt-4 mb-1 flex h-12 items-center justify-between rounded-2xl bg-kesar px-4 text-[16px] font-semibold text-white"
          >
            <span className="truncate">Up next: {next.name}</span>
            <ChevronRight className="h-5 w-5 shrink-0" />
          </a>
        )}
      </div>

      {(motivation || config.dailyQuote) && (
        <blockquote className="mt-4 rounded-2xl bg-genda-soft px-4 py-3 text-[16px] italic leading-relaxed">{motivation || config.dailyQuote}</blockquote>
      )}

      <section aria-label="Today’s Aahanik" className="mt-6">
        <h2 className="text-[24px] font-extrabold">Today’s Aahanik</h2>
        <p className="text-[14px] text-muted-foreground">Tap a tile to tick it. Rajipo is added straight away.</p>
        {section(main, 'main')}
      </section>

      {bonus.length > 0 && (
        <section aria-label="Bonus Rajipo" className="mt-8 rounded-3xl border-2 border-b-[5px] border-[#f3d9a8] bg-[#fffaf0] p-4">
          <div className="flex items-center gap-2">
            <Star className="h-6 w-6 fill-genda text-genda" />
            <h2 className="mr-auto text-[24px] font-extrabold">Bonus Rajipo</h2>
            <span className={cn('rounded-full px-2.5 py-1 text-[13px] font-semibold', 'bg-white text-muted-foreground')}>
              {bonus.filter((a) => done.has(a.id)).length}/{bonus.length}
            </span>
          </div>
          <p className="text-[14px] text-muted-foreground">Extra seva and smaran. Adds Rajipo, doesn’t affect your streak.</p>
          {section(bonus, 'bonus')}
        </section>
      )}

      <BadgeStrip rajipo={stats.rajipo} stages={config.achievementStages ?? []} />

      {celebrate && <Celebration total={main.length} streak={stats.streak} onClose={() => setCelebrate(false)} />}
    </div>
  )
}
