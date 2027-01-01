'use client'

import { useMemo, useRef, useState } from 'react'
import { Button } from '@/components/base/buttons/button'
import { TaskListCard } from '@/components/home/task-list-card'
import { TaskRow, type TaskData } from '@/components/home/task-row'
import { NoAahanik } from '@/components/home/no-aahanik'
import { StarIcon, SparkleIcon, StreakIcon } from '@/components/icons'
import { StatTiles } from '@/components/stat-tiles'
import { Celebration, shouldCelebrate } from '@/components/home/celebration'
import { BadgeCelebration } from '@/components/home/badge-celebration'
import { YearInAahanikCelebration } from '@/components/home/year-in-aahanik'
import { GuruStrip } from '@/components/home/guru-strip'
import { DailyQuoteCard } from '@/components/home/daily-quote-card'
import { LogsNotice } from '@/components/home/logs-notice'
import { BadgeRow } from '@/components/home/badge-row'
import { useTicks } from '@/components/home/use-ticks'
import { acknowledgeBadgeCelebrationAction, acknowledgeYearInAahanikAction } from '@/app/actions/tracker'
import { WeekStrip, type WeekDay } from '@/components/home/week-strip'
import { encouragement, nextTaskLabel } from '@/lib/encouragement'
import { ACTIVITY_GROUPS, type ActivityGroup } from '@/lib/constants'
import { addDays, tierIndex } from '@/lib/policy'
import { swaminiVatoLink, vachnamrutLink } from '@/lib/vanchan-links'
import { dayMark } from '@/lib/tracker-summary'
import { NO_AAHANIK } from '@/lib/ticks'
import type { TrackerState } from '@/lib/dal/tracker'
import type { ReminderPref } from '@/lib/dal/push'
import type { YearInAahanikData } from '@/lib/dal/year-in-aahanik'
import type { AppConfigData } from '@/db'
import { withBhai } from '@/lib/format'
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
  /** Set only the first time this member opens the app on their own birthday each year —
   * server-gated (lib/dal/year-in-aahanik.ts + app/(app)/(home)/page.tsx), never recomputed client-side. */
  yearInAahanik: YearInAahanikData | null
  /** First name, for the greeting line. */
  firstName: string
  username: string
  /** Where ticks wait on this phone until they are saved. */
  ticksKey: string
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


export function TodayView({ initial, config, quote, reminders, showLogsNotice, lastCelebratedBadgeIndex, yearInAahanik, firstName, username, ticksKey }: Props) {
  const [reminderBy, setReminderBy] = useState(() => new Map(reminders.map((r) => [r.activityId, r])))
  /** 0 = today, 1..pastDays.length = that many days back. */
  const [dayIndex, setDayIndex] = useState(0)
  const [celebrate, setCelebrate] = useState(false)
  const [badgeCelebrate, setBadgeCelebrate] = useState<number | null>(null)
  const [yearWrap, setYearWrap] = useState(yearInAahanik)
  const ackedBadgeIndex = useRef(lastCelebratedBadgeIndex)
  const pendingBadgeTier = useRef<number | null>(null)
  const stages = config.achievementStages ?? []

  const { view, tick } = useTicks({
    initial,
    fullDayBonus: config.perfectDayBonus ?? 0,
    storageKey: ticksKey,
    onSaved: (rajipo) => {
      const newTier = stages.length ? tierIndex(rajipo, stages) : -1
      if (newTier <= ackedBadgeIndex.current) return
      ackedBadgeIndex.current = newTier
      void acknowledgeBadgeCelebrationAction(newTier)
      // Never stack two celebration modals: the badge one waits for the day's to close.
      if (celebrate) pendingBadgeTier.current = newTier
      else setBadgeCelebrate(newTier)
    },
  })
  const isToday = dayIndex === 0
  const selected = isToday ? null : initial.pastDays[dayIndex - 1]
  const dayDate = isToday ? initial.date : selected!.date
  const allMain = useMemo(() => initial.activities.filter((a) => a.kind === 'main'), [initial.activities])
  const pastByDate = useMemo(() => new Map(initial.pastDays.map((p) => [p.date, p])), [initial.pastDays])

  const selectedAvailable = useMemo(() => new Set(selected?.available ?? []), [selected])
  const acts = isToday ? initial.activities : initial.activities.filter((a) => selectedAvailable.has(a.id))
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
  // Today and the backfillable days follow the ticks on screen; older days come from the
  // server, where "full" is the actual recorded 100% day (lib/dal/tracker.ts), not re-derived
  // against today's current main-task list — a task added or removed since would otherwise
  // make a past day's mark wrong.
  const week: WeekDay[] = initial.week.map((w) => {
    const past = pastByDate.get(w.date)
    const thisIsToday = w.date === initial.date
    if (!past && !thisIsToday) return w
    const list = thisIsToday ? allMain : allMain.filter((a) => past!.available.includes(a.id))
    const doneSet = new Set(view.days[w.date].done)
    const full = list.length > 0 && list.every((a) => doneSet.has(a.id))
    return { date: w.date, mark: dayMark({ ...view.days[w.date], full }) }
  })
  /** The most recent past day that still has something left, if any — the one "fill it in" points at. */
  const nextToFillIn = initial.pastDays.find((p) => {
    const list = allMain.filter((a) => p.available.includes(a.id))
    const doneSet = new Set(view.days[p.date].done)
    return list.some((a) => !doneSet.has(a.id))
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
        return [a.id, { id: a.id, name: a.name, points: a.points, oneTime: a.oneTime, link: readingLink || a.link, reading: reading || undefined }]
      }),
    )
  }, [initial.activities, config.vanchan])

  const toggle = (id: string) => {
    // Celebrate on the tap that completes today, not when the server has heard about it.
    if (isToday && count === main.length - 1 && main.some((a) => a.id === id) && !done.has(id) && shouldCelebrate(initial.date)) setCelebrate(true)
    tick(id, dayDate)
  }

  // initial.date is the "active" day (with the DAY_START_HOUR grace period applied); during that
  // grace window it's still yesterday's calendar date, so the calendar "today" sits one day ahead.
  const calendarToday = initial.isYesterday ? addDays(initial.date, 1) : initial.date
  const labelFor = (date: string) => (date === calendarToday ? 'Today' : date === addDays(calendarToday, -1) ? 'Yesterday' : fmt(date, { weekday: 'short', day: 'numeric' }))
  const todayLabel = labelFor(initial.date)

  const rows = (list: typeof main) =>
    list.map((a) => (
      <TaskRow
        key={a.id}
        task={tasks.get(a.id)!}
        done={done.has(a.id)}
        streak={isToday ? (view.streaks[a.id] ?? 0) : 0}
        onToggle={() => toggle(a.id)}
        reminder={reminderBy.get(a.id)}
        onReminderSaved={(pref) => setReminderBy((m) => new Map(m).set(a.id, pref))}
      />
    ))

  // Shared between both layouts below — identical regardless of which one's showing. A pill per
  // day (today, plus the BACKFILL_DAYS days before it) so a missed day isn't limited to "yesterday".
  const dayPicker = (
    <div className="flex gap-2 overflow-x-auto px-1" role="tablist" aria-label="Day">
      {[{ index: 0, date: initial.date }, ...initial.pastDays.map((p, i) => ({ index: i + 1, date: p.date }))].map(({ index, date }) => {
        const list = index === 0 ? allMain : allMain.filter((a) => initial.pastDays[index - 1].available.includes(a.id))
        const complete = list.length > 0 && list.every((a) => view.days[date].done.includes(a.id))
        return (
          <button
            key={date}
            type="button"
            role="tab"
            aria-selected={dayIndex === index}
            onClick={() => setDayIndex(index)}
            className={cn(
              'flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-caption font-medium transition-colors',
              dayIndex === index
                ? 'bg-orange-500 text-white dark:bg-genda'
                : 'bg-orange-50 text-orange-600 hover:bg-orange-100 dark:bg-surface-elevated dark:text-muted-foreground',
            )}
          >
            {labelFor(date)}
            {complete && <span aria-hidden="true">✓</span>}
          </button>
        )
      })}
    </div>
  )
  const prevDayNotice = !isToday && (
    <div className="flex items-center justify-between gap-3">
      <p className="text-caption text-muted-foreground">Forgot something on {fmt(dayDate, { weekday: 'long', day: 'numeric', month: 'short' })}? Tick it here to keep your streak.</p>
      <Button color="secondary" className="shrink-0" onPress={() => setDayIndex(0)}>
        Back to {todayLabel.toLowerCase()}
      </Button>
    </div>
  )
  const fillInLink = isToday && nextToFillIn && (
    <button
      type="button"
      onClick={() => setDayIndex(initial.pastDays.indexOf(nextToFillIn) + 1)}
      className="min-h-11 self-center px-4 text-caption text-muted-foreground underline-offset-4 transition-colors hover:text-ink hover:underline"
    >
      Missed something {labelFor(nextToFillIn.date) === 'Yesterday' ? 'yesterday' : `on ${labelFor(nextToFillIn.date)}`}? Fill it in
    </button>
  )
  const mainCard = (
    <TaskListCard title={isToday ? 'Today’s Aahanik' : `Aahanik on ${fmt(dayDate, { weekday: 'long' })}`} done={count} total={main.length}>
      {rows(main)}
    </TaskListCard>
  )
  const bonusCards = bonusGroups.map(([title, list]) => (
    <TaskListCard
      key={title}
      title={title}
      description={title === 'Bonus Rajipo' ? 'Extra seva and smaran. Adds Rajipo, not needed for a Super day.' : 'Adds Rajipo, not needed for a Super day.'}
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
        streak={view.streak}
        bonus={config.perfectDayBonus ?? 0}
        onClose={() => {
          setCelebrate(false)
          if (pendingBadgeTier.current !== null) {
            setBadgeCelebrate(pendingBadgeTier.current)
            pendingBadgeTier.current = null
          }
        }}
      />
      <BadgeCelebration tierIndex={badgeCelebrate} rajipo={view.rajipo} isOpen={badgeCelebrate !== null} onClose={() => setBadgeCelebrate(null)} />
      <YearInAahanikCelebration
        data={yearWrap}
        firstName={firstName}
        onClose={() => {
          if (yearWrap) void acknowledgeYearInAahanikAction(yearWrap.year)
          setYearWrap(null)
        }}
      />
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
              {isToday ? `${greeting(initial.hour)}, ${withBhai(firstName)} 🙏` : 'Aahanik'}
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
                { icon: SparkleIcon, emoji: '✨', value: view.rajipo.toLocaleString('en-IN'), label: 'Rajipo', tone: 'amber' },
                { icon: StreakIcon, emoji: '🔥', value: `${view.streak}`, suffix: 'd', label: 'Day streak', tone: 'orange' },
                { icon: StarIcon, emoji: '⭐', value: `${view.days[dayDate].points}`, suffix: 'pts', label: isToday ? 'Today' : 'That day', tone: 'emerald' },
              ]}
            />
          </div>
        </div>

        {/* Badges — the sibling app shows these right on Home, between the stats card and
            the progress bar, not tucked away on the profile page only. */}
        <BadgeRow rajipo={view.rajipo} stages={config.achievementStages ?? []} username={username} />

        {/* The main card: one metric, as a flat fraction + bar (not a ring). Once every main
            task is done it flips to a solid marigold-to-amber gradient for the rest of the
            day — a lasting "you're done" state, not just a one-off popup (the Celebration
            modal still fires once, the moment it happens; this is what's left on screen
            after that closes). */}
        {(() => {
          const allDone = main.length > 0 && count === main.length
          return (
            <section
              aria-label={isToday ? 'Today’s progress' : `Progress on ${fmt(dayDate, { weekday: 'long' })}`}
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
                    {isToday ? 'Today’s' : `${fmt(dayDate, { weekday: 'long' })}’s`} Progress
                  </p>
                  <h2 aria-live="polite" className={cn('mt-1 text-balance text-heading', allDone ? 'text-white' : 'text-ink')}>
                    {(() => {
                      if (view.days[dayDate].none) return isToday ? 'Recorded: no Aahanik today' : 'Recorded: no Aahanik that day'
                      const left = main.filter((a) => !done.has(a.id)).map((a) => ({ name: a.name, group: groupOf(a.group) }))
                      const text = encouragement({ left, total: main.length, hour: initial.hour, day: isToday ? 'today' : 'previous' })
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
                {count} of {main.length} Aahanik done. {bonusCount} of {bonus.length} bonus done. <span key={view.days[dayDate].points}>{view.days[dayDate].points} Rajipo {isToday ? 'today' : 'that day'}.</span>
              </p>

              <WeekStrip days={week} streak={view.streak} current={dayDate} inverted={allDone} />
            </section>
          )
        })()}

        {/* Daily quote — the sibling's dedicated gradient card, shown after the progress bar. */}
        {quote && <DailyQuoteCard quote={quote} />}
      </section>

      <div className="flex flex-col gap-3 px-4">
        {dayPicker}
        {prevDayNotice}
        {mainCard}
        {fillInLink}
        {bonusCards}
        {view.days[dayDate].ids.length === 0 && <NoAahanik on={view.days[dayDate].none} today={isToday} onToggle={() => tick(NO_AAHANIK, dayDate)} />}
      </div>

      {celebrationModals}
    </div>
  )
}
