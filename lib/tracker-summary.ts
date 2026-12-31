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
  v: 1
  /** The person's total when this was written. Any tick changes it, so a different total on
   * their user document means something was saved without updating this summary. */
  rajipo: number
  base: { date: string; runs: Record<string, number>; fullRun: number; lastFull: string | null }
  days: Record<string, SummaryDay>
  /** One-time tasks ever completed. */
  oneTime: string[]
}
export interface SummaryDay {
  ids: string[]
  points: number
  /** Recorded as a 100% day. */
  full: boolean
}

/** Days kept in full. Home shows seven; the rest is room for a changed time zone. */
const KEEP = 9
const WEEK = 7

export function buildSummary(input: {
  logs: { date: string; ids: string[]; points: number }[]
  fullDates: Iterable<string>
  oneTime: string[]
  rajipo: number
  active: string
}): TrackerSummary {
  const full = new Set(input.fullDates)
  const dates = [...new Set([...input.logs.map((l) => l.date), ...full])].sort()
  const byDate = new Map(input.logs.map((l) => [l.date, l]))
  const days: TrackerSummary['days'] = {}
  for (const d of dates) days[d] = { ids: byDate.get(d)?.ids ?? [], points: byDate.get(d)?.points ?? 0, full: full.has(d) }
  const start = dates.length ? addDays(dates[0], -1) : addDays(input.active, -KEEP)
  return advance({ v: 1, rajipo: input.rajipo, base: { date: start, runs: {}, fullRun: 0, lastFull: null }, days, oneTime: input.oneTime }, input.active)
}

/** Folds days that can no longer change into `base`. Returns a new summary. */
export function advance(s: TrackerSummary, active: string): TrackerSummary {
  const until = addDays(active, -KEEP)
  const days = { ...s.days }
  let { date, runs, fullRun, lastFull } = s.base
  while (date < until) {
    date = addDays(date, 1)
    const day = days[date]
    runs = Object.fromEntries((day?.ids ?? []).map((id) => [id, (runs[id] ?? 0) + 1]))
    fullRun = day?.full ? fullRun + 1 : 0
    if (day?.full) lastFull = date
    delete days[date]
  }
  return { ...s, base: { date, runs, fullRun, lastFull }, days }
}

export function isStale(s: TrackerSummary | undefined, rajipo: number, active: string): boolean {
  return !s || s.v !== 1 || s.rajipo !== rajipo || s.base.date > addDays(active, -WEEK)
}

/** Days in a row up to today, or up to yesterday if today isn't done yet. */
function run(s: TrackerSummary, active: string, on: (d: SummaryDay) => boolean, before: number): number {
  const has = (d: string) => !!s.days[d] && on(s.days[d])
  let day = has(active) ? active : addDays(active, -1)
  let n = 0
  while (day > s.base.date && has(day)) {
    n++
    day = addDays(day, -1)
  }
  return day === s.base.date ? n + before : n
}
export const taskStreak = (s: TrackerSummary, id: string, active: string) => run(s, active, (d) => d.ids.includes(id), s.base.runs[id] ?? 0)
export const fullDayStreak = (s: TrackerSummary, active: string) => run(s, active, (d) => d.full, s.base.fullRun)

export function lastFullDate(s: TrackerSummary): string | null {
  const recent = Object.keys(s.days).filter((d) => s.days[d].full).sort()
  return recent.at(-1) ?? s.base.lastFull
}
