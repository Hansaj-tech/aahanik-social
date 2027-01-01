'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { Button } from '@/components/base/buttons/button'
import { TaskListCard } from '@/components/home/task-list-card'
import { TaskRow, type TaskData } from '@/components/home/task-row'
import { ReminderSheet } from '@/components/home/reminder-sheet'
import { BellIcon, ChevronLeft, ChevronRight } from '@/components/icons'
import { NoAahanik } from '@/components/home/no-aahanik'
import { RajipoCard } from '@/components/home/rajipo-card'
import { StatTilesRow } from '@/components/home/stat-tiles-row'
import { Celebration, shouldCelebrate } from '@/components/home/celebration'
import { GuruStrip } from '@/components/home/guru-strip'
import { DailyQuoteCard } from '@/components/home/daily-quote-card'
import { LogsNotice } from '@/components/home/logs-notice'
import { MedalDialog } from '@/components/medals/medal-dialog'
import { MedalRow } from '@/components/medals/medal-row'
import { useTicks } from '@/components/home/use-ticks'
import { YearInAahanikCelebration } from '@/components/home/year-in-aahanik'
import { acknowledgeYearInAahanikAction, markMedalsSeenAction } from '@/app/actions/tracker'
import { WeekStrip, type WeekDay } from '@/components/home/week-strip'
import { earnedMedals, type MedalId, type MedalStats } from '@/lib/medals'
import { swaminiVatoLink, vachnamrutLink } from '@/lib/vanchan-links'
import { dayMark } from '@/lib/tracker-summary'
import { NO_AAHANIK } from '@/lib/ticks'
import type { TrackerState } from '@/lib/dal/tracker'
import type { ReminderPref } from '@/lib/dal/push'
import type { YearInAahanikData } from '@/lib/dal/year-in-aahanik'
import type { AppConfigData } from '@/db'

interface Props {
  initial: TrackerState
  config: AppConfigData
  /** The current quote/motivation line, pre-resolved server-side (stable across hydration). */
  quote: string | null
  /** This member's saved reminders, so each task's row can show its time. */
  reminders: ReminderPref[]
  /** Show the one-time notice that a Kshetra admin can see this member's daily logs. */
  showLogsNotice: boolean
  /** ગુણ this member wrote, for the medals. */
  guns: Pick<MedalStats, 'gunsWritten' | 'gunsApproved'>
  /** Medals already shown, kept on the server. Null before the first one ever. */
  seenMedals: string[] | null
  /** Only on their birthday, until it has been seen. */
  yearInAahanik: YearInAahanikData | null
  username: string
  /** Where ticks wait on this phone until they are saved. */
  ticksKey: string
}

const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', o)
const NONE: MedalId[] = []
/** Shown since the app was opened, in case home comes back from memory with an older list. */
const shownNow = new Set<string>()


export function TodayView({ initial, config, quote, reminders, showLogsNotice, guns, seenMedals, yearInAahanik, username, ticksKey }: Props) {
  const [reminderBy, setReminderBy] = useState(() => new Map(reminders.map((r) => [r.activityId, r])))
  const [reminding, setReminding] = useState(false)
  /** The day on screen: today, or one of the past days that can still be filled in. */
  const [chosen, setChosen] = useState(initial.date)
  const [year, setYear] = useState(yearInAahanik)
  const [celebrate, setCelebrate] = useState(false)
  const [newMedals, setNewMedals] = useState<MedalId[]>([])
  const [saved, setSaved] = useState<{ from: TrackerState; stats: Pick<MedalStats, 'rajipo' | 'longestStreak' | 'tally'> } | null>(null)
  const { rajipo, longestStreak, tally } = saved?.from === initial ? saved.stats : initial
  const medalStats: MedalStats = { rajipo, longestStreak, tally, ...guns }
  // Someone who used Aahanik before there were medals has the ones they'd already earned on their
  // profile, without a pop-up for each.
  const dayCelebrated = useRef(false)
  const seen = useRef(new Set<string>(seenMedals ?? earnedMedals(medalStats)))
  const showNew = (stats: MedalStats) => {
    const fresh = earnedMedals(stats).filter((id) => !seen.current.has(id) && !shownNow.has(`${username} ${id}`))
    if (!fresh.length) return
    for (const id of fresh) {
      seen.current.add(id)
      shownNow.add(`${username} ${id}`)
    }
    void markMedalsSeenAction(earnedMedals(stats))
    // Not the first Super day, if its own card has just celebrated it.
    setNewMedals((m) => [...m, ...fresh.filter((id) => id !== 'super-day' || !dayCelebrated.current)])
  }
  // Earned somewhere else, like a ગુણ that was approved.
  useEffect(() => {
    showNew(medalStats)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initial])

  const { view, tick } = useTicks({
    initial,
    fullDayBonus: config.perfectDayBonus ?? 0,
    storageKey: ticksKey,
    onSaved: ({ rajipo, longestStreak, tally }) => {
      setSaved({ from: initial, stats: { rajipo, longestStreak, tally } })
      showNew({ rajipo, longestStreak, tally, ...guns })
    },
  })
  // Back to today if a new day has arrived and the chosen one is now too old.
  const past = initial.pastDays.find((p) => p.date === chosen)
  const isToday = !past
  const dayDate = past?.date ?? initial.date
  const allMain = initial.activities.filter((a) => a.kind === 'main')

  const acts = past ? initial.activities.filter((a) => past.available.includes(a.id)) : initial.activities
  const main = acts.filter((a) => a.kind === 'main')
  const bonus = acts.filter((a) => a.kind === 'bonus')
  const done = new Set(view.days[dayDate].done)
  const count = main.filter((a) => done.has(a.id)).length
  const bonusCount = bonus.filter((a) => done.has(a.id)).length
  // Admin-named categories (e.g. "Seva") get their own card; everything else stays under "Bonus Rajipo".
  const bonusGroups = (() => {
    const m = new Map<string, typeof bonus>()
    for (const a of bonus) {
      const key = a.category || 'Bonus Rajipo'
      const list = m.get(key)
      if (list) list.push(a)
      else m.set(key, [a])
    }
    return [...m.entries()]
  })()
  // Today and the days that can be filled in follow the ticks on screen; older days come from the server, where
  // "full" is the actual recorded 100% day (lib/dal/tracker.ts), not re-derived against
  // today's current main-task list — a task added or removed since would otherwise make a
  // past day's mark wrong.
  const week: WeekDay[] = initial.week.map((w) => {
    const p = initial.pastDays.find((d) => d.date === w.date)
    if (!p && w.date !== initial.date) return w
    const list = p ? allMain.filter((a) => p.available.includes(a.id)) : allMain
    const full = list.length > 0 && list.every((a) => view.days[w.date].done.includes(a.id))
    return { date: w.date, mark: dayMark({ ...view.days[w.date], full }) }
  })
  const tasks = useMemo(() => {
    const v = config.vanchan ?? {}
    return new Map<string, TaskData>(
      initial.activities.map((a) => {
        const reading = a.id === 'vachnamrut-vanchan' ? v.vachnamrut : a.id === 'swamini-vato-vanchan' ? v.swaminiVato : undefined
        const readingLink =
          a.id === 'vachnamrut-vanchan'
            ? (v.vachnamrutNo ? vachnamrutLink(v.vachnamrutNo) : undefined)
            : a.id === 'swamini-vato-vanchan'
              ? (v.vatoPrakaran && v.vatoBeg ? swaminiVatoLink(v.vatoPrakaran, v.vatoBeg, v.vatoIncrement ?? 5) : undefined)
              : undefined
        return [a.id, { id: a.id, name: a.name, oneTime: a.oneTime, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const toggle = (id: string) => {
    // Celebrate on the tap that completes today, not when the server has heard about it.
    if (isToday && count === main.length - 1 && main.some((a) => a.id === id) && !done.has(id) && shouldCelebrate(initial.date)) {
      dayCelebrated.current = true
      setCelebrate(true)
    }
    tick(id, dayDate)
  }

  const weekday = (date: string) => fmt(date, { weekday: 'long' })

  const rows = (list: typeof main) =>
    list.map((a) => (
      <TaskRow
        key={a.id}
        task={tasks.get(a.id)!}
        done={done.has(a.id)}
        onToggle={() => toggle(a.id)}
        reminder={reminderBy.get(a.id)}
        onReminder={() => setReminding(true)}
      />
    ))

  /** Steps through today and the past days that can still be filled in, oldest first. */
  const days = [...initial.pastDays.map((p) => p.date).reverse(), initial.date]
  const at = days.indexOf(dayDate)
  const arrow = (Icon: typeof ChevronLeft, label: string, to: string | undefined) => (
    <button
      type="button"
      aria-label={label}
      disabled={!to}
      onClick={() => to && setChosen(to)}
      className="relative flex h-9 w-12 shrink-0 items-center justify-center text-brand-600 transition-[scale,opacity] duration-150 before:absolute before:-inset-y-1 before:inset-x-0 active:scale-90 disabled:opacity-30"
    >
      <Icon className="h-6 w-6" />
    </button>
  )
  const dayStepper = (
    <div role="group" aria-label="Day" className="flex items-center justify-between rounded-full bg-hairline">
      {arrow(ChevronLeft, 'Previous day', days[at - 1])}
      <span aria-live="polite" className="text-body font-medium text-ink">
        {fmt(dayDate, { day: 'numeric', month: 'long' })}
      </span>
      {arrow(ChevronRight, 'Next day', days[at + 1])}
    </div>
  )
  const mainCard = (
    <TaskListCard
      title={isToday ? 'Today’s Aahanik' : `Aahanik on ${weekday(dayDate)}`}
      points={main.map((a) => a.points)}
      action={
        <button type="button" onClick={() => setReminding(true)} aria-label="Reminders" className="-mr-2.5 -mt-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink-soft transition-[scale,opacity] duration-150 active:scale-90 active:opacity-60">
          <BellIcon className="h-6 w-6" />
        </button>
      }
    >
      {rows(main)}
    </TaskListCard>
  )
  const bonusCards = bonusGroups.map(([title, list]) => (
    <TaskListCard key={title} title={title} points={list.map((a) => a.points)}>
      {rows(list)}
    </TaskListCard>
  ))
  const celebrationModals = (
    <>
      <Celebration
        isOpen={celebrate}
        total={main.length}
        bonus={config.perfectDayBonus ?? 0}
        onClose={() => setCelebrate(false)}
      />
      {/* Never two pop-ups at once: this one waits for the others to close. */}
      <MedalDialog ids={celebrate || year ? NONE : newMedals} stats={medalStats} isNew onClose={() => setNewMedals([])} />
      {year && (
        <YearInAahanikCelebration
          data={year}
          onClose={() => {
            void acknowledgeYearInAahanikAction(year.year)
            setYear(null)
          }}
        />
      )}
    </>
  )

  return (
    <div className="pb-6">
      {/* flex + gap-4, not individually-tuned margins per block — the sibling app's main
          uses one uniform gap between every top-level section, not ad hoc mb-/mt- spacing
          that drifts out of sync as sections are added or reordered. */}
      <section className="flex flex-col gap-4 p-4">
        {/* The Guru photo banner, flush edge-to-edge in its own card, same as the sibling
            app's — the topmost thing on the page, above the day's own Rajipo card. */}
        <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm dark:border-hairline dark:bg-background">
          <GuruStrip images={config.guruImages ?? []} />
        </div>
        {/* The week is a second card, tucked 24 behind the first and sliding out below it. */}
        <div className="isolate">
          <RajipoCard
            rajipo={view.rajipo}
            earned={view.days[dayDate].points > 0 ? `+${view.days[dayDate].points} ${isToday ? 'today' : fmt(dayDate, { weekday: 'short' })}` : null}
            streak={view.streak}
            label={`${isToday ? 'Today' : weekday(dayDate)}’s Aahanik`}
            done={count}
            total={main.length}
            none={view.days[dayDate].none}
          />
          <section aria-label="Last seven days" className="tray-out relative -z-10 -mt-6 rounded-b-2xl border border-t-0 border-hairline bg-background px-2 pb-4 pt-10 shadow-card">
            <WeekStrip days={week} current={dayDate} />
          </section>
        </div>
        <p className="sr-only" aria-live="polite">
          {count} of {main.length} Aahanik done. {bonusCount} of {bonus.length} bonus done. <span key={view.days[dayDate].points}>{view.days[dayDate].points} Rajipo {isToday ? 'today' : 'that day'}.</span>
        </p>
        {showLogsNotice && <LogsNotice />}
        {/* The quote, its own card, separate from the photo banner above. */}
        <div className="rounded-2xl border border-hairline bg-background p-3 shadow-card">
          <DailyQuoteCard quote={quote} />
        </div>
        <StatTilesRow streak={view.streak} rajipo={view.rajipo} points={view.days[dayDate].points} pointsLabel={isToday ? 'Today' : 'That day'} />

        <MedalRow stats={medalStats} />
      </section>

      <div className="flex flex-col gap-4 px-4">
        {dayStepper}
        {mainCard}
        {bonusCards}
        {view.days[dayDate].ids.length === 0 && <NoAahanik on={view.days[dayDate].none} today={isToday} onToggle={() => tick(NO_AAHANIK, dayDate)} />}
      </div>

      <ReminderSheet
        tasks={initial.activities}
        reminders={reminderBy}
        isOpen={reminding}
        onClose={() => setReminding(false)}
        onChange={(prefs) => setReminderBy((m) => new Map([...m, ...prefs.map((p) => [p.activityId, p] as const)]))}
      />
      {celebrationModals}
    </div>
  )
}
