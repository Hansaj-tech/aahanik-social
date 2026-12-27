'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { TaskListCard } from '@/components/home/task-list-card'
import { TaskRow, type TaskData } from '@/components/home/task-row'
import { StarIcon, SparkleIcon, StreakIcon } from '@/components/icons'
import { StatTiles } from '@/components/stat-tiles'
import { Celebration, shouldCelebrate } from '@/components/home/celebration'
import { BadgeCelebration } from '@/components/home/badge-celebration'
import { GuruBanner } from '@/components/home/guru-banner'
import { GuruStrip } from '@/components/home/guru-strip'
import { DailyQuoteCard } from '@/components/home/daily-quote-card'
import { LogsNotice } from '@/components/home/logs-notice'
import { BadgeRow } from '@/components/home/badge-row'
import { ticksSettledAction, toggleActivityAction, acknowledgeBadgeCelebrationAction } from '@/app/actions/tracker'
import { WeekStrip, type WeekDay } from '@/components/home/week-strip'
import { encouragement } from '@/lib/encouragement'
import { ACTIVITY_GROUPS, type ActivityGroup } from '@/lib/constants'
import { tierIndex } from '@/lib/policy'
import type { TrackerState } from '@/lib/dal/tracker'
import type { ReminderPref } from '@/lib/dal/push'
import type { AppConfigData } from '@/db'
import { cn } from '@/lib/utils'
import { useDesignPref } from '@/components/design-pref'

type Day = 'today' | 'previous'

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
  const [designPref] = useDesignPref()
  const [reminderBy, setReminderBy] = useState(() => new Map(reminders.map((r) => [r.activityId, r])))
  const [day, setDay] = useState<Day>('today')
  const [doneBy, setDoneBy] = useState(() => ({ today: new Set(initial.done), previous: new Set(initial.previous.done) }))
  const [pointsBy, setPointsBy] = useState({ today: initial.todayPoints, previous: initial.previous.points })
  const [totals, setTotals] = useState({ rajipo: initial.rajipo, streak: initial.streak })
  const [celebrate, setCelebrate] = useState(false)
  const [badgeCelebrate, setBadgeCelebrate] = useState<number | null>(null)
  const ackedBadgeIndex = useRef(lastCelebratedBadgeIndex)
  const pendingBadgeTier = useRef<number | null>(null)
  const stages = config.achievementStages ?? []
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
    return () => {
      // Leaving before the timer fired: settle now, so remembered pages are not out of date.
      if (refreshTimer.current) {
        clearTimeout(refreshTimer.current)
        void ticksSettledAction()
      }
    }
  }, [])

  const prevAvailable = useMemo(() => new Set(initial.previous.available), [initial.previous.available])
  const acts = day === 'today' ? initial.activities : initial.activities.filter((a) => prevAvailable.has(a.id))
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
  const prevMain = initial.activities.filter((a) => a.kind === 'main' && prevAvailable.has(a.id))
  // Today and yesterday follow the ticks on screen; older days come from the server, where
  // "full" is the actual recorded 100% day (lib/dal/tracker.ts), not re-derived against
  // today's current main-task list — a task added or removed since would otherwise make a
  // past day's mark wrong.
  const week: WeekDay[] = initial.week.map((w) => {
    const isPrev = w.date === initial.previous.date
    const live = isPrev || w.date === initial.date
    const list = isPrev ? prevMain : initial.activities.filter((a) => a.kind === 'main')
    const n = live ? list.filter((a) => doneBy[isPrev ? 'previous' : 'today'].has(a.id)).length : w.done
    const full = live ? list.length > 0 && n >= list.length : w.full
    return { date: w.date, mark: n === 0 ? 'none' : full ? 'full' : 'some' }
  })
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
    const basePts = (initial.activities.find((a) => a.id === id)?.points ?? 0) * (on ? 1 : -1)
    const isMain = main.some((a) => a.id === id)
    const wasPerfect = isMain && main.length > 0 && count === main.length
    const willBePerfect = isMain && main.length > 0 && (on ? count + 1 : count - 1) >= main.length
    // The tick that completes the day (or the untick that breaks it) also moves the
    // perfect-day bonus server-side (lib/dal/tracker.ts) — predict that here too, or the
    // Rajipo number shows too little, then visibly jumps once the slower confirmation lands.
    const bonusDelta = isMain && wasPerfect !== willBePerfect ? (config.perfectDayBonus ?? 0) * (willBePerfect ? 1 : -1) : 0
    const pts = basePts + bonusDelta
    const completesToday = d === 'today' && on && isMain && count === main.length - 1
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
      const dayCelebrates = completesToday && shouldCelebrate(initial.date)
      if (dayCelebrates) setCelebrate(true)
      const newTier = stages.length ? tierIndex(res.data.rajipo, stages) : -1
      if (newTier > ackedBadgeIndex.current) {
        ackedBadgeIndex.current = newTier
        void acknowledgeBadgeCelebrationAction(newTier)
        // Never stack two celebration modals: the badge one waits for the day's to close.
        if (dayCelebrates) pendingBadgeTier.current = newTier
        else setBadgeCelebrate(newTier)
      }
      if (refreshTimer.current) clearTimeout(refreshTimer.current)
      refreshTimer.current = setTimeout(() => {
        refreshTimer.current = null
        void ticksSettledAction()
      }, 2500)
    } else {
      apply(!on, -pts)
      toast.error(res.error)
    }
  }

  const dayDate = day === 'today' ? initial.date : initial.previous.date
  const todayLabel = initial.isYesterday ? 'Yesterday' : 'Today'
  const prevLabel = initial.isYesterday ? fmt(initial.previous.date, { weekday: 'short', day: 'numeric' }) : 'Yesterday'

  const rows = (list: typeof main, bonus: boolean) =>
    list.map((a) => (
      <TaskRow
        key={a.id}
        task={tasks.get(a.id)!}
        done={done.has(a.id)}
        bonus={bonus}
        streak={day === 'today' ? (initial.streaks[a.id] ?? 0) : 0}
        onToggle={() => toggle(a.id)}
        reminder={reminderBy.get(a.id)}
        onReminderSaved={(pref) => setReminderBy((m) => new Map(m).set(a.id, pref))}
        variant={designPref}
      />
    ))

  // Shared between both layouts below — identical regardless of which one's showing.
  const prevDayNotice = day === 'previous' && (
    <div className="flex items-center justify-between gap-3">
      <p className="text-caption text-muted-foreground">
        Forgot something on {fmt(dayDate, { weekday: 'long', day: 'numeric', month: 'short' })}? Tick it here to keep your streak.
      </p>
      <Button color="secondary" className="shrink-0" onPress={() => setDay('today')}>
        Back to {todayLabel.toLowerCase()}
      </Button>
    </div>
  )
  const fillInLink = day === 'today' && prevLeft > 0 && (
    <button
      type="button"
      onClick={() => setDay('previous')}
      className="min-h-11 self-center px-4 text-caption text-muted-foreground underline-offset-4 transition-colors hover:text-ink hover:underline"
    >
      Missed something {prevLabel === 'Yesterday' ? 'yesterday' : `on ${prevLabel}`}? Fill it in
    </button>
  )
  const mainCard = (
    <TaskListCard
      title={day === 'today' ? 'Today’s Aahanik' : `Aahanik on ${fmt(dayDate, { weekday: 'long' })}`}
      done={count}
      total={main.length}
      tone={designPref === 'new' ? 'plain-new' : 'plain'}
    >
      {rows(main, false)}
    </TaskListCard>
  )
  const bonusCards = (tone: 'brand' | 'brand-legacy') =>
    bonusGroups.map(([title, list]) => (
      <TaskListCard
        key={title}
        title={title}
        description={title === 'Bonus Rajipo' ? 'Extra seva and smaran. Adds Rajipo, not part of your streak.' : 'Adds Rajipo, not part of your streak.'}
        icon={StarIcon}
        done={list.filter((a) => done.has(a.id)).length}
        total={list.length}
        tone={tone}
      >
        {rows(list, true)}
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

  if (designPref === 'classic') {
    return (
      <div className="pb-6">
        <section className="px-4 pb-5 pt-4">
          <div className="mb-4 flex items-center justify-between gap-3">
            <div>
              <p className="text-caption font-medium text-muted-foreground">{fmt(dayDate, { weekday: 'long', month: 'short', day: 'numeric' })}</p>
              <h1 className="text-display font-display font-bold tracking-tight text-ink">Aahanik</h1>
            </div>
            {totals.streak > 0 && (
              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-brand-700/20 bg-brand-50 px-3.5 py-1.5 text-caption font-medium tabular-nums text-brand-800">
                <StreakIcon className="h-3.5 w-3.5 text-brand-700" />
                {totals.streak} day streak
              </span>
            )}
          </div>
          {showLogsNotice && <LogsNotice />}
          <GuruBanner images={config.guruImages ?? []} quote={quote} />
          <section
            aria-label={day === 'today' ? 'Today’s progress' : `Progress on ${fmt(dayDate, { weekday: 'long' })}`}
            className="rounded-[24px] bg-background p-5 shadow-card"
          >
            <div className="flex items-start justify-between gap-4">
              <div className="min-w-0">
                <p className="text-caption text-muted-foreground">{day === 'today' ? 'Today’s' : `${fmt(dayDate, { weekday: 'long' })}’s`} Progress</p>
                <h2 aria-live="polite" className="mt-1 text-balance text-heading text-ink">
                  {encouragement({ left: main.filter((a) => !done.has(a.id)).map((a) => ({ name: a.name, group: groupOf(a.group) })), total: main.length, hour: initial.hour, day })}
                </h2>
              </div>
              <span className="shrink-0 font-display text-heading font-bold tabular-nums text-brand-700">
                {count}/{main.length}
              </span>
            </div>

            <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-surface-elevated">
              <div
                className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-[width] duration-300 ease-[var(--ease-out)]"
                style={{ width: `${main.length ? (count / main.length) * 100 : 0}%` }}
              />
            </div>
            <p className="sr-only" aria-live="polite">
              {count} of {main.length} Aahanik done. {bonusCount} of {bonus.length} bonus done. <span key={pointsBy[day]}>{pointsBy[day]} Rajipo {day === 'today' ? 'today' : 'that day'}.</span>
            </p>

            <WeekStrip days={week} streak={totals.streak} current={dayDate} />
          </section>

          <div className="mt-4">
            <StatTiles
              items={[
                { icon: SparkleIcon, value: totals.rajipo.toLocaleString('en-IN'), label: 'Rajipo', tone: 'brand' },
                { icon: StreakIcon, value: `${totals.streak}d`, label: 'Day streak', tone: 'genda' },
                { icon: StarIcon, value: `${pointsBy[day]}pts`, label: day === 'today' ? 'Today' : 'That day', tone: 'teal' },
              ]}
            />
          </div>
        </section>

        <div className="flex flex-col gap-3 px-4">
          {prevDayNotice}
          {mainCard}
          {fillInLink}
          {bonusCards('brand-legacy')}
        </div>

        {celebrationModals}
      </div>
    )
  }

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
              {day === 'today' ? `${greeting(initial.hour)}, ${firstName} 🙏` : 'Aahanik'}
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
              variant="new"
              items={[
                { icon: SparkleIcon, emoji: '✨', value: totals.rajipo.toLocaleString('en-IN'), label: 'Rajipo', tone: 'amber' },
                { icon: StreakIcon, emoji: '🔥', value: `${totals.streak}`, suffix: 'd', label: 'Day streak', tone: 'orange' },
                { icon: StarIcon, emoji: '⭐', value: `${pointsBy[day]}`, suffix: 'pts', label: day === 'today' ? 'Today' : 'That day', tone: 'emerald' },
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
              aria-label={day === 'today' ? 'Today’s progress' : `Progress on ${fmt(dayDate, { weekday: 'long' })}`}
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
                    {day === 'today' ? 'Today’s' : `${fmt(dayDate, { weekday: 'long' })}’s`} Progress
                  </p>
                  <h2 aria-live="polite" className={cn('mt-1 text-balance text-heading', allDone ? 'text-white' : 'text-ink')}>
                    {encouragement({ left: main.filter((a) => !done.has(a.id)).map((a) => ({ name: a.name, group: groupOf(a.group) })), total: main.length, hour: initial.hour, day })}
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
                {count} of {main.length} Aahanik done. {bonusCount} of {bonus.length} bonus done. <span key={pointsBy[day]}>{pointsBy[day]} Rajipo {day === 'today' ? 'today' : 'that day'}.</span>
              </p>

              <WeekStrip days={week} streak={totals.streak} current={dayDate} inverted={allDone} />
            </section>
          )
        })()}

        {/* Daily quote — the sibling's dedicated gradient card, shown after the progress bar. */}
        {quote && <DailyQuoteCard quote={quote} />}
      </section>

      <div className="flex flex-col gap-3 px-4">
        {prevDayNotice}
        {mainCard}
        {fillInLink}
        {bonusCards('brand')}
      </div>

      {celebrationModals}
    </div>
  )
}
