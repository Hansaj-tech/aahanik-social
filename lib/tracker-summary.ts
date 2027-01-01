import { addDays } from '@/lib/policy'

/**
 * A small running summary of someone's ticks (users/{uid}/summary/tracker), so home doesn't read
 * their whole history to show streaks. It is only ever a copy: the day documents stay the record,
 * and `isStale` sends the reader back to them whenever the two could disagree.
 *
 * The last few days are kept in full, because today and yesterday can still change. Everything
 * older is settled, and folded into `base` as "days in a row up to and including base.date".
 * That keeps it the same size however long someone has used the app.
 */
export interface TrackerSummary {
  v: 2
  /** The person's total when this was written. Any tick changes it, so a different total on
   * their user document means something was saved without updating this summary. */
  rajipo: number
  base: { date: string; runs: Record<string, number>; recordedRun: number; lastRecorded: string | null }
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
  return advance({ v: 2, rajipo: input.rajipo, base: { date: start, runs: {}, recordedRun: 0, lastRecorded: null }, days, oneTime: input.oneTime }, input.active)
}

/** Folds days that can no longer change into `base`. Returns a new summary. */
export function advance(s: TrackerSummary, active: string): TrackerSummary {
  const until = addDays(active, -KEEP)
  const days = { ...s.days }
  let { date, runs, recordedRun, lastRecorded } = s.base
  while (date < until) {
    date = addDays(date, 1)
    const day = days[date]
    runs = Object.fromEntries((day?.ids ?? []).map((id) => [id, (runs[id] ?? 0) + 1]))
    recordedRun = isFullDay(day) ? recordedRun + 1 : 0
    if (isFullDay(day)) lastRecorded = date
    delete days[date]
  }
  return { ...s, base: { date, runs, recordedRun, lastRecorded }, days }
}

export function isStale(s: TrackerSummary | undefined, rajipo: number, active: string): boolean {
  return !s || s.v !== 2 || s.rajipo !== rajipo || s.base.date > addDays(active, -WEEK)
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

export const taskStreak = (s: TrackerSummary, id: string, active: string) => run(s, active, (d) => d.ids.includes(id), s.base.runs[id] ?? 0)
export const recordedStreak = (s: TrackerSummary, active: string) => run(s, active, isFullDay, s.base.recordedRun)
/** Days in a row up to two days ago: the part of the streak that can no longer change. */
export const settledStreak = (s: TrackerSummary, active: string) => runTo(s, addDays(active, -2), isFullDay, s.base.recordedRun)

export function lastRecordedDate(s: TrackerSummary): string | null {
  const recent = Object.keys(s.days).filter((d) => isFullDay(s.days[d])).sort()
  return recent.at(-1) ?? s.base.lastRecorded
}
