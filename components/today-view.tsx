'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Clock, Flame, Star } from 'lucide-react'
import { toast } from 'sonner'
import { Mala } from '@/components/mala'
import { TaskRow, type TaskRowData } from '@/components/task-row'
import { BadgeStrip } from '@/components/badge-strip'
import { toggleActivityAction } from '@/app/actions/tracker'
import { ACTIVITY_GROUPS, GROUP_LABEL, type ActivityGroup } from '@/lib/constants'
import type { TrackerState } from '@/lib/dal/tracker'
import type { AppConfigData } from '@/db/schema'

interface Props {
  firstName: string
  initial: TrackerState
  config: AppConfigData
  motivation: string | null
}

function groupOf(g: string): ActivityGroup {
  return (ACTIVITY_GROUPS as readonly string[]).includes(g) ? (g as ActivityGroup) : 'other'
}

export function TodayView({ firstName, initial, config, motivation }: Props) {
  const router = useRouter()
  const [done, setDone] = useState(() => new Set(initial.done))
  const [stats, setStats] = useState({ todayPoints: initial.todayPoints, rajipo: initial.rajipo, streak: initial.streak })
  const [pending, setPending] = useState<Set<string>>(new Set())
  const refreshTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  // New server data (another day, or after refresh) replaces local state.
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
  const byPoints = new Map(initial.activities.map((a) => [a.id, a.points]))

  const rows = useMemo(() => {
    const v = config.vanchan ?? {}
    return new Map<string, TaskRowData>(
      initial.activities.map((a) => {
        const reading = a.id === 'vachnamrut-vanchan' ? v.vachnamrut : a.id === 'swamini-vato-vanchan' ? v.swaminiVato : undefined
        const readingLink = a.id === 'vachnamrut-vanchan' ? v.vachnamrutLink : a.id === 'swamini-vato-vanchan' ? v.swaminiVatoLink : undefined
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, endDate: a.endDate, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const toggle = async (id: string) => {
    if (pending.has(id)) return
    const next = !done.has(id)
    const pts = byPoints.get(id) ?? 0
    setDone((s) => {
      const n = new Set(s)
      if (next) n.add(id)
      else n.delete(id)
      return n
    })
    setStats((s) => ({ ...s, todayPoints: s.todayPoints + (next ? pts : -pts), rajipo: s.rajipo + (next ? pts : -pts) }))
    setPending((p) => new Set(p).add(id))
    const res = await toggleActivityAction(id, next)
    setPending((p) => {
      const n = new Set(p)
      n.delete(id)
      return n
    })
    if (res.ok) {
      setStats(res.data)
      // Let the leaderboard catch up once tapping settles.
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => router.refresh(), 2500)
    } else {
      setDone((s) => {
        const n = new Set(s)
        if (next) n.delete(id)
        else n.add(id)
        return n
      })
      setStats((s) => ({ ...s, todayPoints: s.todayPoints - (next ? pts : -pts), rajipo: s.rajipo - (next ? pts : -pts) }))
      toast.error(res.error)
    }
  }

  const mainDone = main.map((a) => done.has(a.id))
  const count = mainDone.filter(Boolean).length
  const bonusDone = bonus.filter((a) => done.has(a.id)).length
  const dateLabel = new Date(`${initial.date}T12:00:00`).toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })
  const guru = config.guruImages?.[0] ?? '/mahant-swami.png'

  const renderGroups = (list: typeof main) =>
    ACTIVITY_GROUPS.map((g) => {
      const items = list.filter((a) => groupOf(a.group) === g)
      if (items.length === 0) return null
      return (
        <div key={g} className="border-t border-stone first:border-t-0">
          <h3 className="px-4 pb-1 pt-4 text-[16px] font-extrabold text-muted-foreground">{GROUP_LABEL[g]}</h3>
          <ul>
            {items.map((a) => (
              <TaskRow
                key={a.id}
                task={rows.get(a.id)!}
                done={done.has(a.id)}
                streak={initial.streaks[a.id] ?? 0}
                onToggle={() => toggle(a.id)}
              />
            ))}
          </ul>
        </div>
      )
    })

  return (
    <>
      <section className="px-4 pt-6">
        <h1 className="text-[34px]">Jai Swaminarayan, {firstName}</h1>
        <p className="mt-1 text-muted-foreground">{dateLabel}</p>
        {initial.isYesterday && (
          <p className="mt-3 flex items-start gap-2 rounded-xl bg-genda-soft px-3 py-2.5 text-[15px]">
            <Clock className="mt-0.5 h-4 w-4 shrink-0 text-kesar-deep" />
            It’s before 6 AM, so you’re still filling in yesterday’s Aahanik.
          </p>
        )}

        <div className="mt-6 flex flex-col items-center">
          <Mala done={mainDone} size={248}>
            <Image
              src={guru}
              alt="Mahant Swami Maharaj"
              width={112}
              height={112}
              unoptimized
              className="h-[112px] w-[112px] rounded-full object-cover ring-4 ring-white"
              priority
            />
          </Mala>
          <p className="mt-1 font-display text-[28px] font-extrabold leading-none" aria-live="polite">
            {count} of {main.length}
          </p>
          <div className="mt-3 flex flex-wrap items-center justify-center gap-x-5 gap-y-1 text-[15px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 fill-genda text-genda" />
              <span>
                <strong className="font-extrabold text-foreground">{stats.streak}</strong>-day streak
              </span>
            </span>
            <span>
              <strong className="font-extrabold text-foreground">{stats.rajipo.toLocaleString('en-IN')}</strong> Rajipo
            </span>
            <span>
              <strong className="font-extrabold text-foreground">+{stats.todayPoints}</strong> today
            </span>
          </div>
        </div>

        {count < main.length && (
          <nav aria-label="Still to do" className="mt-5">
            <p className="text-[15px] font-medium text-muted-foreground">Still to do</p>
            <ul className="mt-2 flex flex-wrap gap-2">
              {main
                .filter((a) => !done.has(a.id))
                .map((a) => (
                  <li key={a.id}>
                    <a
                      href={`#t-${a.id}`}
                      className="inline-flex h-9 items-center rounded-full border border-stone bg-white px-3 text-[14px] font-medium hover:border-kesar hover:text-kesar-deep"
                    >
                      {a.name}
                    </a>
                  </li>
                ))}
            </ul>
          </nav>
        )}
        {count === main.length && main.length > 0 && (
          <p className="mt-5 rounded-xl bg-genda-soft px-3 py-2.5 text-center text-[15px]">
            Today’s Aahanik is complete. Jai Swaminarayan! Bonus Rajipo is below.
          </p>
        )}
      </section>

      {(motivation || config.dailyQuote) && (
        <blockquote className="mx-4 mt-6 border-l-4 border-genda pl-4 text-[17px] italic leading-relaxed text-foreground">
          {motivation || config.dailyQuote}
        </blockquote>
      )}

      <section aria-label="Today’s Aahanik" className="mt-6 border-t border-stone">
        <div className="px-4 pt-4">
          <h2 className="text-[22px] font-extrabold">Today’s Aahanik</h2>
          <p className="text-[14px] text-muted-foreground">Tap a task to tick it. Rajipo is added straight away.</p>
        </div>
        {renderGroups(main)}
      </section>

      {bonus.length > 0 && (
        <section aria-label="Bonus Rajipo" className="mt-2 border-t-4 border-genda bg-[#fffaf0]">
          <div className="flex items-center gap-2 px-4 pt-4">
            <Star className="h-5 w-5 fill-genda text-genda" />
            <h2 className="mr-auto text-[22px] font-extrabold">Bonus Rajipo</h2>
            <span className="text-[14px] text-muted-foreground">
              {bonusDone} of {bonus.length} done
            </span>
          </div>
          <p className="px-4 pt-1 text-[14px] text-muted-foreground">Extra seva and smaran. These add Rajipo but don’t affect your streak.</p>
          {renderGroups(bonus)}
        </section>
      )}

      <BadgeStrip rajipo={stats.rajipo} stages={config.achievementStages ?? []} />
    </>
  )
}
