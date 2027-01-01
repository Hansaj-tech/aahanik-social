import { BACKFILL_DAYS } from '@/lib/constants'
import { addDays } from '@/lib/policy'

/**
 * A small running summary of someone's ticks (users/{uid}/summary/tracker), so home doesn't read
 * their whole history to show the streak. It is only ever a copy: the day documents stay the record,
 * and `isStale` sends the reader back to them whenever the two could disagree.
 *
 * The last few days are kept in full, because today and yesterday can still change. Everything
 * older is settled, and folded into `base` as "days in a row up to and including base.date".
 * That keeps it the same size however long someone has used the app.
 */
export interface TrackerSummary {
  v: 3
  /** The person's total when this was written. Any tick changes it, so a different total on
   * their user document means something was saved without updating this summary. */
  rajipo: number
  base: { date: string; recordedRun: number; lastRecorded: string | null; tally: MedalTally }
  days: Record<string, SummaryDay>
  /** One-time tasks ever completed. */
  oneTime: string[]
}
export interface SummaryDay {
  ids: string[]
  points: number
  /** Recorded as a 100% day. */
  full: boolean
  /** Reported as "No Aahanik". */
  none: boolean
}

/** What the medals need to know about someone's days, beyond their totals. */
export interface MedalTally {
  /** The run each kind of day is on, and the longest it has ever been. */
  now: Record<RunKind, number>
  best: Record<RunKind, number>
  /** Days each of these was done, ever. */
  counts: Record<CountKind, number>
}
const did = (...ids: string[]) => (d: SummaryDay) => ids.every((id) => d.ids.includes(id))
const RUNS = {
  full: (d: SummaryDay) => d.full,
  aarti: did('morning-aarti', 'evening-aarti'),
  mansi: did('mansi-1', 'mansi-2', 'mansi-3'),
}
const COUNTS = {
  full: RUNS.full,
  'vachnamrut-vanchan': did('vachnamrut-vanchan'),
  'swamini-vato-vanchan': did('swamini-vato-vanchan'),
  'nitya-prerna-shravan': did('nitya-prerna-shravan'),
  chesta: did('chesta'),
}
type RunKind = keyof typeof RUNS
type CountKind = keyof typeof COUNTS
const each = <K extends string>(on: Record<K, unknown>, value: (k: K) => number) => Object.fromEntries((Object.keys(on) as K[]).map((k) => [k, value(k)])) as Record<K, number>
const NO_TALLY: MedalTally = { now: each(RUNS, () => 0), best: each(RUNS, () => 0), counts: each(COUNTS, () => 0) }

function addDay(t: MedalTally, day: SummaryDay | undefined): MedalTally {
  const now = each(RUNS, (k) => (day && RUNS[k](day) ? t.now[k] + 1 : 0))
  return { now, best: each(RUNS, (k) => Math.max(t.best[k], now[k])), counts: each(COUNTS, (k) => t.counts[k] + (day && COUNTS[k](day) ? 1 : 0)) }
}
/** The settled days in `base`, plus the recent ones that can still change. */
export function medalTally(s: TrackerSummary): MedalTally {
  const last = Object.keys(s.days).sort().at(-1) ?? s.base.date
  let tally = s.base.tally
  for (let d = addDays(s.base.date, 1); d <= last; d = addDays(d, 1)) tally = addDay(tally, s.days[d])
  return tally
}

/** A day is "attended" once anything is recorded for it, including "No Aahanik" — used for
 * attendance reporting (lib/dal/monthly-report.ts), not the streak. */
export const isRecorded = (d: { ids: string[]; none: boolean } | undefined) => !!d && (d.none || d.ids.length > 0)

/** A day counts for the streak only once it's a full day — every main task done. Reporting
 * "No Aahanik", or ticking only bonus tasks, keeps a record but doesn't extend the streak. */
export const isFullDay = (d: { full: boolean } | undefined) => !!d && d.full

export type DayMark = 'empty' | 'none' | 'some' | 'full'
/** How a day shows in the week strip. */
export const dayMark = (d: Omit<SummaryDay, 'points'> | undefined): DayMark => (!d ? 'empty' : d.full ? 'full' : d.ids.length ? 'some' : d.none ? 'none' : 'empty')

/** Days kept in full. Home shows seven; the rest is room for a changed time zone. */
const KEEP = 9
const WEEK = 7

export function buildSummary(input: {
  logs: { date: string; ids: string[]; points: number; none?: boolean }[]
  fullDates: Iterable<string>
  oneTime: string[]
  rajipo: number
  active: string
}): TrackerSummary {
  const full = new Set(input.fullDates)
  const dates = [...new Set([...input.logs.map((l) => l.date), ...full])].sort()
  const byDate = new Map(input.logs.map((l) => [l.date, l]))
  const days: TrackerSummary['days'] = {}
  for (const d of dates) days[d] = { ids: byDate.get(d)?.ids ?? [], points: byDate.get(d)?.points ?? 0, full: full.has(d), none: byDate.get(d)?.none ?? false }
  const start = dates.length ? addDays(dates[0], -1) : addDays(input.active, -KEEP)
  return advance({ v: 3, rajipo: input.rajipo, base: { date: start, recordedRun: 0, lastRecorded: null, tally: NO_TALLY }, days, oneTime: input.oneTime }, input.active)
}

/** Folds days that can no longer change into `base`. Returns a new summary. */
export function advance(s: TrackerSummary, active: string): TrackerSummary {
  const until = addDays(active, -KEEP)
  const days = { ...s.days }
  let { date, recordedRun, lastRecorded, tally } = s.base
  while (date < until) {
    date = addDays(date, 1)
    const day = days[date]
    recordedRun = isFullDay(day) ? recordedRun + 1 : 0
    if (isFullDay(day)) lastRecorded = date
    tally = addDay(tally, day)
    delete days[date]
  }
  return { ...s, base: { date, recordedRun, lastRecorded, tally }, days }
}

export function isStale(s: TrackerSummary | undefined, rajipo: number, active: string): boolean {
  return !s || s.v !== 3 || s.rajipo !== rajipo || s.base.date > addDays(active, -WEEK)
}

/** Days in a row up to and including `day`. */
function runTo(s: TrackerSummary, day: string, on: (d: SummaryDay) => boolean, before: number): number {
  let n = 0
  while (day > s.base.date && s.days[day] && on(s.days[day])) {
    n++
    day = addDays(day, -1)
  }
  return day === s.base.date ? n + before : n
}
/** Days in a row up to today, or up to yesterday if today isn't done yet. */
const run = (s: TrackerSummary, active: string, on: (d: SummaryDay) => boolean, before: number) =>
  runTo(s, s.days[active] && on(s.days[active]) ? active : addDays(active, -1), on, before)

export const recordedStreak = (s: TrackerSummary, active: string) => run(s, active, isFullDay, s.base.recordedRun)
/** Days in a row up to the last day that can no longer be filled in: the part of the streak that can't change. */
export const settledStreak = (s: TrackerSummary, active: string) => runTo(s, addDays(active, -BACKFILL_DAYS - 1), isFullDay, s.base.recordedRun)

export function lastRecordedDate(s: TrackerSummary): string | null {
  const recent = Object.keys(s.days).filter((d) => isFullDay(s.days[d])).sort()
  return recent.at(-1) ?? s.base.lastRecorded
}
