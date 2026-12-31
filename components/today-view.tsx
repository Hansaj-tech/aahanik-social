'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { TaskListCard } from '@/components/home/task-list-card'
import { TaskRow, type TaskData } from '@/components/home/task-row'
import { StarIcon, SparkleIcon, StreakIcon } from '@/components/icons'
import { StatTiles } from '@/components/stat-tiles'
import { Celebration, shouldCelebrate } from '@/components/home/celebration'
import { BadgeCelebration } from '@/components/home/badge-celebration'
import { GuruStrip } from '@/components/home/guru-strip'
import { DailyQuoteCard } from '@/components/home/daily-quote-card'
import { LogsNotice } from '@/components/home/logs-notice'
import { BadgeRow } from '@/components/home/badge-row'
import { leaveHomeAction, saveTicksAction, acknowledgeBadgeCelebrationAction } from '@/app/actions/tracker'
import { callAction } from '@/lib/call-action'
import { WeekStrip, type WeekDay } from '@/components/home/week-strip'
import { encouragement, nextTaskLabel } from '@/lib/encouragement'
import { ACTIVITY_GROUPS, BACKFILL_DAYS, type ActivityGroup } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import { swaminiVatoLink, vachnamrutLink } from '@/lib/vanchan-links'
import type { TickChange, TrackerState } from '@/lib/dal/tracker'
import type { ReminderPref } from '@/lib/dal/push'
import type { AppConfigData } from '@/db'
import { cn } from '@/lib/utils'

interface Props {
  initial: TrackerState
  config: AppConfigData
  /** The current quote/motivation line, pre-resolved server-side (stable across hydration). */
  quote: string | null
  /** This member's saved reminders, so each task row's bell shows whether one's set. */
  reminders: ReminderPref[]
  /** Show the one-time notice that a Kshetra admin can see this member's daily logs. */
  showLogsNotice: boolean
  /** Highest badge tier already celebrated, server-tracked — -1 if none yet. */
  lastCelebratedBadgeIndex: number
  /** First name, for the greeting line. */
  firstName: string
  username: string
}

// initial.hour (not new Date()) — it's the server-computed hour in the person's own
// timezone, already stable across hydration the same way the quote above it is.
function greeting(hour: number): string {
  if (hour < 12) return 'Good morning'
  if (hour < 17) return 'Good afternoon'
  return 'Good evening'
}

const groupOf = (g: string): ActivityGroup => ((ACTIVITY_GROUPS as readonly string[]).includes(g) ? (g as ActivityGroup) : 'other')
const fmt = (d: string, o: Intl.DateTimeFormatOptions) => new Date(`${d}T12:00:00`).toLocaleDateString('en-IN', o)


export function TodayView({ initial, config, quote, reminders, showLogsNotice, lastCelebratedBadgeIndex, firstName, username }: Props) {
  const [reminderBy, setReminderBy] = useState(() => new Map(reminders.map((r) => [r.activityId, r])))
  // 0 = today; 1..BACKFILL_DAYS = that many days back, picked from the date picker below.
  const [day, setDay] = useState(0)
  const [doneBy, setDoneBy] = useState<Record<number, Set<string>>>(() => ({
    0: new Set(initial.done),
    ...Object.fromEntries(initial.pastDays.map((p, i) => [i + 1, new Set(p.done)])),
  }))
  const [pointsBy, setPointsBy] = useState<Record<number, number>>(() => ({
    0: initial.todayPoints,
    ...Object.fromEntries(initial.pastDays.map((p, i) => [i + 1, p.points])),
  }))
  const [totals, setTotals] = useState({ rajipo: initial.rajipo, streak: initial.streak })
  // Per-task streaks, kept client-side so ticking bumps a row's own "N day streak" text
  // immediately instead of waiting on the next full page load — see the +1/-1 math in toggle().
  const [streaksBy, setStreaksBy] = useState(() => ({ ...initial.streaks }))
  const [celebrate, setCelebrate] = useState(false)
  const [badgeCelebrate, setBadgeCelebrate] = useState<number | null>(null)
  const ackedBadgeIndex = useRef(lastCelebratedBadgeIndex)
  const pendingBadgeTier = useRef<number | null>(null)
  const stages = config.achievementStages ?? []

  // Taps waiting to be saved, newest per task. The first goes straight away; any made while it
  // is on its way are sent together next, so ticking quickly doesn't queue up one save per tap.
  const waiting = useRef(new Map<string, TickChange>())
  const sending = useRef<TickChange[] | null>(null)
  /** Something was saved, so remembered pages (leaderboard, profile, this one) are out of date. */
  const changed = useRef(false)
  const justFinished = useRef(false)
  /** What the server last confirmed, to go back to if a save fails. */
  const confirmed = useRef({ doneBy, pointsBy, totals, streaksBy })

  // Fresh server data (new day, or after refresh) replaces local state.
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    confirmed.current = {
      doneBy: { today: new Set(initial.done), previous: new Set(initial.previous.done) },
      pointsBy: { today: initial.todayPoints, previous: initial.previous.points },
      totals: { rajipo: initial.rajipo, streak: initial.streak },
      streaksBy: { ...initial.streaks },
    }
    setDoneBy({ today: new Set(initial.done), previous: new Set(initial.previous.done) })
    setPointsBy({ today: initial.todayPoints, previous: initial.previous.points })
    setTotals({ rajipo: initial.rajipo, streak: initial.streak })
    setStreaksBy({ ...initial.streaks })
  }
  // Leaving home: let the other pages catch up. Moving to another page makes Next.js drop the answer
  // to a save still on its way, so anything unconfirmed goes along again (repeating it is harmless).
  useEffect(
    () => () => {
      const unconfirmed = [...(sending.current ?? []), ...waiting.current.values()]
      waiting.current.clear()
      if (changed.current || unconfirmed.length) void leaveHomeAction(unconfirmed)
    },
    [],
  )

  // Which (non-one-time) tasks were actually available on each backfillable past day —
  // offset 1..BACKFILL_DAYS, keyed the same way as doneBy/pointsBy.
  const availableByOffset = useMemo(() => {
    const m = new Map<number, Set<string>>()
    initial.pastDays.forEach((p, i) => m.set(i + 1, new Set(p.available)))
    return m
  }, [initial.pastDays])
  const mainByOffset = (offset: number) =>
    offset === 0
      ? initial.activities.filter((a) => a.kind === 'main')
      : initial.activities.filter((a) => a.kind === 'main' && availableByOffset.get(offset)?.has(a.id))

  const acts = day === 0 ? initial.activities : initial.activities.filter((a) => availableByOffset.get(day)?.has(a.id))
  const main = acts.filter((a) => a.kind === 'main')
  const bonus = acts.filter((a) => a.kind === 'bonus')
  const done = doneBy[day]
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
  // Today and the backfillable past days follow the ticks on screen; older days come from
  // the server, where "full" is the actual recorded 100% day (lib/dal/tracker.ts), not
  // re-derived against today's current main-task list — a task added or removed since
  // would otherwise make a past day's mark wrong.
  const week: WeekDay[] = initial.week.map((w) => {
    const pastIdx = initial.pastDays.findIndex((p) => p.date === w.date)
    const isToday = w.date === initial.date
    const offset = isToday ? 0 : pastIdx + 1
    const live = isToday || pastIdx >= 0
    const list = live ? mainByOffset(offset) : []
    const n = live ? list.filter((a) => doneBy[offset]?.has(a.id)).length : w.done
    const full = live ? list.length > 0 && n >= list.length : w.full
    return { date: w.date, mark: n === 0 ? 'none' : full ? 'full' : 'some' }
  })
  const leftByOffset = (offset: number) => mainByOffset(offset).filter((a) => !doneBy[offset]?.has(a.id)).length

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
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const show = (to: typeof confirmed.current) => {
    setDoneBy(to.doneBy)
    setPointsBy(to.pointsBy)
    setTotals(to.totals)
    setStreaksBy(to.streaksBy)
  }

  const save = async () => {
    if (sending.current) return
    while (waiting.current.size) {
      sending.current = [...waiting.current.values()]
      waiting.current.clear()
      const res = await callAction(saveTicksAction(sending.current))
      if (!res.ok) {
        waiting.current.clear()
        justFinished.current = false
        show(confirmed.current)
        toast.error(res.error)
        break
      }
      changed.current = true
      const { days, streaks, rajipo, streak, rejected } = res.data
      const was = confirmed.current
      confirmed.current = {
        doneBy: { today: days.today ? new Set(days.today.done) : was.doneBy.today, previous: days.previous ? new Set(days.previous.done) : was.doneBy.previous },
        pointsBy: { today: days.today?.points ?? was.pointsBy.today, previous: days.previous?.points ?? was.pointsBy.previous },
        totals: { rajipo, streak },
        streaksBy: { ...was.streaksBy, ...streaks },
      }
      if (rejected.length) toast.error(rejected[0].error)
      // More taps came in meanwhile: what's on screen is ahead of this answer, so leave it.
      if (waiting.current.size) continue
      show(confirmed.current)

      const mainToday = initial.activities.filter((a) => a.kind === 'main')
      const dayCelebrates = justFinished.current && mainToday.every((a) => confirmed.current.doneBy.today.has(a.id)) && shouldCelebrate(initial.date)
      justFinished.current = false
      if (dayCelebrates) setCelebrate(true)
      const newTier = stages.length ? tierIndex(rajipo, stages) : -1
      if (newTier > ackedBadgeIndex.current) {
        ackedBadgeIndex.current = newTier
        void acknowledgeBadgeCelebrationAction(newTier)
        // Never stack two celebration modals: the badge one waits for the day's to close.
        if (dayCelebrates) pendingBadgeTier.current = newTier
        else setBadgeCelebrate(newTier)
      }
    }
    sending.current = null
  }

  const toggle = (id: string) => {
    const d = day
    const on = !doneBy[d].has(id)
    const basePts = (initial.activities.find((a) => a.id === id)?.points ?? 0) * (on ? 1 : -1)
    const isMain = main.some((a) => a.id === id)
    const wasPerfect = isMain && main.length > 0 && count === main.length
    const willBePerfect = isMain && main.length > 0 && (on ? count + 1 : count - 1) >= main.length
    // The tick that completes the day (or the untick that breaks it) also moves the
    // perfect-day bonus server-side (lib/dal/tracker.ts) — predict that here too, or the
    // Rajipo number shows too little, then visibly jumps once the slower confirmation lands.
    const bonusDelta = isMain && wasPerfect !== willBePerfect ? (config.perfectDayBonus ?? 0) * (willBePerfect ? 1 : -1) : 0
    const pts = basePts + bonusDelta
    if (d === 'today' && isMain) justFinished.current = on && count === main.length - 1
    // Both predicted the same way the Rajipo delta above is: a day-level streak and a
    // per-task streak are exactly +1 once today's own tick lands, −1 if it's undone — see
    // lib/policy.ts's streakFromDates — so there's no need to wait on the server's slower
    // confirmation before the number on screen moves.
    const dayStreakDelta = isMain && wasPerfect !== willBePerfect ? (willBePerfect ? 1 : -1) : 0
    const taskStreakDelta = d === 'today' && !tasks.get(id)?.oneTime ? (on ? 1 : -1) : 0
    setDoneBy((s) => {
      const n = new Set(s[d])
      if (on) n.add(id)
      else n.delete(id)
      return { ...s, [d]: n }
    })
    setPointsBy((p) => ({ ...p, [d]: p[d] + pts }))
    setTotals((t) => ({ rajipo: t.rajipo + pts, streak: Math.max(0, t.streak + dayStreakDelta) }))
    if (taskStreakDelta !== 0) setStreaksBy((s) => ({ ...s, [id]: Math.max(0, (s[id] ?? 0) + taskStreakDelta) }))
    waiting.current.set(`${d}:${id}`, { id, done: on, day: d })
    void save()
  }

  const dayDate = day === 0 ? initial.date : initial.pastDays[day - 1].date
  const todayLabel = initial.isYesterday ? 'Yesterday' : 'Today'
  // Offset 1 is the literal calendar day before `date` unless the grace period has already
  // shifted "today" back by one (isYesterday) — same special case the single "fill in
  // yesterday" link used to handle, just generalized to every offset in the picker.
  const dayLabel = (offset: number, date: string) =>
    offset === 1 && !initial.isYesterday ? 'Yesterday' : fmt(date, { weekday: 'short', day: 'numeric' })

  const rows = (list: typeof main) =>
    list.map((a) => (
      <TaskRow
        key={a.id}
        task={tasks.get(a.id)!}
        done={done.has(a.id)}
        streak={day === 0 ? (streaksBy[a.id] ?? 0) : 0}
        onToggle={() => toggle(a.id)}
        reminder={reminderBy.get(a.id)}
        onReminderSaved={(pref) => setReminderBy((m) => new Map(m).set(a.id, pref))}
      />
    ))

  // A persistent date picker: today, plus up to BACKFILL_DAYS days back, so a missed
  // Aahanik can still be filled in without losing the streak. A small dot flags a past
  // day that still has something left to tick.
  const dayPicker = (
    <div className="-mx-1 flex items-center gap-2 overflow-x-auto px-1 pb-1" role="radiogroup" aria-label="Choose a day to fill in">
      {Array.from({ length: BACKFILL_DAYS + 1 }, (_, offset) => {
        const date = offset === 0 ? initial.date : initial.pastDays[offset - 1].date
        const label = offset === 0 ? todayLabel : dayLabel(offset, date)
        const flagged = offset !== 0 && day !== offset && leftByOffset(offset) > 0
        return (
          <button
            key={offset}
            type="button"
            onClick={() => setDay(offset)}
            aria-pressed={day === offset}
            className={cn(
              'relative shrink-0 rounded-full px-4 py-2 text-caption font-medium transition-colors',
              day === offset
                ? 'bg-orange-500 text-white dark:bg-genda'
                : 'bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-surface-elevated dark:text-muted-foreground',
            )}
          >
            {label}
            {flagged && <span aria-hidden className="absolute right-1.5 top-1.5 h-1.5 w-1.5 rounded-full bg-red-500" />}
          </button>
        )
      })}
    </div>
  )
  // Shared between both layouts below — identical regardless of which one's showing.
  const pastDayNotice = day !== 0 && (
    <p className="px-1 text-caption text-muted-foreground">
      Forgot something on {fmt(dayDate, { weekday: 'long', day: 'numeric', month: 'short' })}? Tick it here to keep your streak.
    </p>
  )
  const mainCard = (
    <TaskListCard title={day === 0 ? 'Today’s Aahanik' : `Aahanik on ${fmt(dayDate, { weekday: 'long' })}`} done={count} total={main.length}>
      {rows(main)}
    </TaskListCard>
  )
  const bonusCards = bonusGroups.map(([title, list]) => (
    <TaskListCard
      key={title}
      title={title}
      description={title === 'Bonus Rajipo' ? 'Extra seva and smaran. Adds Rajipo, not part of your streak.' : 'Adds Rajipo, not part of your streak.'}
      icon={StarIcon}
      done={list.filter((a) => done.has(a.id)).length}
      total={list.length}
      tone="brand"
    >
      {rows(list)}
    </TaskListCard>
  ))
  const celebrationModals = (
    <>
      <Celebration
        isOpen={celebrate}
        total={main.length}
        streak={totals.streak}
        bonus={config.perfectDayBonus ?? 0}
        onClose={() => {
          setCelebrate(false)
          if (pendingBadgeTier.current !== null) {
            setBadgeCelebrate(pendingBadgeTier.current)
            pendingBadgeTier.current = null
          }
        }}
      />
      <BadgeCelebration tierIndex={badgeCelebrate} rajipo={totals.rajipo} isOpen={badgeCelebrate !== null} onClose={() => setBadgeCelebrate(null)} />
    </>
  )

  return (
    <div className="pb-6">
      {/* flex + gap-3, not individually-tuned margins per block — the sibling app's main
          uses one uniform gap between every top-level section, not ad hoc mb-/mt- spacing
          that drifts out of sync as sections are added or reordered. */}
      <section className="flex flex-col gap-3 px-4 pb-5 pt-4">
        <div className="flex items-center justify-between gap-3 px-1 pt-1">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-orange-400 dark:text-genda">{fmt(dayDate, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
            <h1 className="mt-0.5 text-xl font-bold text-orange-900 dark:text-ink">
              {day === 0 ? `${greeting(initial.hour)}, ${firstName} 🙏` : 'Aahanik'}
            </h1>
          </div>
          {/* The sibling's dashboard header has no streak pill here at all — the streak only
              shows once, in the Day Streak stat tile below. A pill here duplicated it. */}
        </div>
        {showLogsNotice && <LogsNotice />}
        {/* Guru carousel + the three stat tiles, one card — matching the sibling app's
            single StatsCard. The quote moves to its own DailyQuoteCard below, same as the
            sibling's separate DailyQuote — StatsCard there never carries a caption. */}
        <div className="overflow-hidden rounded-3xl border border-orange-100 bg-white shadow-sm dark:border-hairline dark:bg-background">
          <GuruStrip images={config.guruImages ?? []} />
          <div className="px-3 py-4">
            <StatTiles
              variant="emoji"
              items={[
                { icon: SparkleIcon, emoji: '✨', value: totals.rajipo.toLocaleString('en-IN'), label: 'Rajipo', tone: 'amber' },
                { icon: StreakIcon, emoji: '🔥', value: `${totals.streak}`, suffix: 'd', label: 'Day streak', tone: 'orange' },
                { icon: StarIcon, emoji: '⭐', value: `${pointsBy[day]}`, suffix: 'pts', label: day === 0 ? 'Today' : 'That day', tone: 'emerald' },
              ]}
            />
          </div>
        </div>

        {/* Badges — the sibling app shows these right on Home, between the stats card and
            the progress bar, not tucked away on the profile page only. */}
        <BadgeRow rajipo={totals.rajipo} stages={config.achievementStages ?? []} username={username} />

        {/* The main card: one metric, as a flat fraction + bar (not a ring). Once every main
            task is done it flips to a solid marigold-to-amber gradient for the rest of the
            day — a lasting "you're done" state, not just a one-off popup (the Celebration
            modal still fires once, the moment it happens; this is what's left on screen
            after that closes). */}
        {(() => {
          const allDone = main.length > 0 && count === main.length
          return (
            <section
              aria-label={day === 0 ? 'Today’s progress' : `Progress on ${fmt(dayDate, { weekday: 'long' })}`}
              className={cn(
                'rounded-3xl border p-5 transition-colors duration-300',
                allDone
                  ? 'border-transparent bg-gradient-to-r from-genda to-amber-500 text-white shadow-card'
                  : 'border-orange-100 bg-white shadow-sm dark:border-hairline dark:bg-background dark:shadow-card',
              )}
            >
              <div className="flex items-start justify-between gap-4">
                <div className="min-w-0">
                  <p className={cn('text-caption', allDone ? 'text-white/80' : 'text-muted-foreground')}>
                    {day === 0 ? 'Today’s' : `${fmt(dayDate, { weekday: 'long' })}’s`} Progress
                  </p>
                  <h2 aria-live="polite" className={cn('mt-1 text-balance text-heading', allDone ? 'text-white' : 'text-ink')}>
                    {(() => {
                      const left = main.filter((a) => !done.has(a.id)).map((a) => ({ name: a.name, group: groupOf(a.group) }))
                      const text = encouragement({ left, total: main.length, hour: initial.hour, day: day === 0 ? 'today' : 'previous' })
                      const highlight = nextTaskLabel(left)
                      const at = highlight ? text.indexOf(highlight) : -1
                      if (at < 0) return text
                      return (
                        <>
                          {text.slice(0, at)}
                          <em className={cn('italic', allDone ? 'text-white' : 'text-orange-600 dark:text-genda')}>{highlight}</em>
                          {text.slice(at + highlight!.length)}
                        </>
                      )
                    })()}
                  </h2>
                </div>
                <span className={cn('shrink-0 font-display text-heading font-bold tabular-nums', allDone ? 'text-white' : 'text-orange-600 dark:text-genda-deep')}>
                  {count}/{main.length}
                </span>
              </div>

              <div className={cn('mt-3 h-2.5 w-full overflow-hidden rounded-full', allDone ? 'bg-white/25' : 'bg-orange-100 dark:bg-surface-elevated')}>
                <div
                  className={cn('h-full rounded-full transition-[width] duration-300 ease-[var(--ease-out)]', allDone ? 'bg-white' : 'bg-gradient-to-r from-genda to-amber-400')}
                  style={{ width: `${main.length ? (count / main.length) * 100 : 0}%` }}
                />
              </div>
              <p className="sr-only" aria-live="polite">
                {count} of {main.length} Aahanik done. {bonusCount} of {bonus.length} bonus done. <span key={pointsBy[day]}>{pointsBy[day]} Rajipo {day === 0 ? 'today' : 'that day'}.</span>
              </p>

              <WeekStrip days={week} streak={totals.streak} current={dayDate} inverted={allDone} />
            </section>
          )
        })()}

        {/* Daily quote — the sibling's dedicated gradient card, shown after the progress bar. */}
        {quote && <DailyQuoteCard quote={quote} />}
      </section>

      <div className="flex flex-col gap-3 px-4">
        {dayPicker}
        {pastDayNotice}
        {mainCard}
        {bonusCards}
      </div>

      {celebrationModals}
    </div>
  )
}
