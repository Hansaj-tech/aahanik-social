import type { Gender } from '@/lib/constants'

/** One member's totals in a report. Read straight off their user document, never their daily logs. */
export interface ReportRow {
  username: string
  displayName: string
  gender: Gender | null
  avatarUrl: string | null
  kshetra: string
  streak: number
  longestStreak: number
  lastRecorded: string | null
  rajipo: number
  days: number
  superDays: number
  /** The same three, for this month only. */
  month: { rajipo: number; days: number; superDays: number }
}

export interface ReportSummary {
  members: number
  /** Share of members on a streak right now, 0..1. */
  onStreak: number
  avgStreak: number
  rajipo: number
  superDays: number
}

const sum = (rows: ReportRow[], f: (r: ReportRow) => number) => rows.reduce((n, r) => n + f(r), 0)

/** Streaks as of now; Rajipo and Super days for this month. */
export function summarize(rows: ReportRow[]): ReportSummary {
  const n = rows.length || 1
  return {
    members: rows.length,
    onStreak: rows.filter((r) => r.streak > 0).length / n,
    avgStreak: Math.round((sum(rows, (r) => r.streak) / n) * 10) / 10,
    rajipo: sum(rows, (r) => r.month.rajipo),
    superDays: sum(rows, (r) => r.month.superDays),
  }
}

/** Members by Kshetra, most Rajipo this month first. Kshetras come in the order given, and any no
 * longer on the list go last. */
export function byKshetra(rows: ReportRow[], order: readonly string[]): { kshetra: string; rows: ReportRow[] }[] {
  const groups = new Map<string, ReportRow[]>()
  const sorted = [...rows].sort((a, b) => b.month.rajipo - a.month.rajipo || a.displayName.localeCompare(b.displayName))
  for (const r of sorted) groups.set(r.kshetra, [...(groups.get(r.kshetra) ?? []), r])
  const at = (k: string) => (order.includes(k) ? order.indexOf(k) : order.length)
  return [...groups].map(([kshetra, list]) => ({ kshetra, rows: list })).sort((a, b) => at(a.kshetra) - at(b.kshetra))
}

export const pct = (n: number) => `${Math.round(n * 100)}%`

/** A name starting with = + - or @ would run as a formula in Excel, so it gets a leading '. */
const cell = (v: string | number | null) => `"${(typeof v === 'string' && /^[=+\-@\t\r]/.test(v) ? `'${v}` : String(v ?? '')).replace(/"/g, '""')}"`

/** The download: a short summary first, then one line per member. */
export function reportCsv(rows: ReportRow[], { title, date, month, order }: { title: string; date: string; month: string; order: readonly string[] }): string {
  const groups = byKshetra(rows, order)
  const line = (name: string, s: ReportSummary) => [name, s.members, pct(s.onStreak), s.avgStreak, s.rajipo, s.superDays]
  const table = [
    [title, date],
    [],
    ['Kshetra', 'Members', 'On a streak', 'Average streak', `Rajipo ${month}`, `Super days ${month}`],
    ...groups.map((g) => line(g.kshetra, summarize(g.rows))),
    ...(groups.length > 1 ? [line('All', summarize(rows))] : []),
    [],
    ['Name', 'Username', 'Kshetra', 'Streak', 'Longest streak', 'Last recorded', `Rajipo ${month}`, `Days ${month}`, `Super days ${month}`, 'Rajipo all time', 'Days all time', 'Super days all time'],
    ...groups.flatMap((g) =>
      g.rows.map((r) => [r.displayName, r.username, r.kshetra, r.streak, r.longestStreak, r.lastRecorded, r.month.rajipo, r.month.days, r.month.superDays, r.rajipo, r.days, r.superDays]),
    ),
  ]
  // The first character tells Excel this is UTF-8, so Gujarati names read correctly.
  return `\uFEFF${table.map((r) => r.map(cell).join(',')).join('\r\n')}`
}
