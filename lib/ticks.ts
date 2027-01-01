import { addDays } from '@/lib/policy'

/** Sent like a tick, for "No Aahanik": nothing done that day, but reported. Task ids always end
 * in random characters or are one of the built-in ones, so none can be called this. */
export const NO_AAHANIK = 'no-aahanik'

/**
 * Ticks on the phone, before the server has them. The screen always shows
 * `project(what the server last confirmed, taps since then)`, so points and the streak move the
 * moment someone taps, and nothing has to be undone by hand if a save is refused.
 */
export interface TickChange {
  id: string
  done: boolean
  /** The Aahanik day it was tapped for ('YYYY-MM-DD'), so a late save still counts for that day. */
  date: string
}

export interface TickDay {
  /** Shown as done: ticked that day, plus one-time tasks done on any day. */
  done: string[]
  /** Ticked on that very day. */
  ids: string[]
  points: number
  none: boolean
}

export interface TickView {
  days: Record<string, TickDay>
  rajipo: number
  /** Days in a row up to the day before the oldest in `days`, which can't change any more. */
  settled: number
  /** Days in a row with anything recorded. */
  streak: number
}

export interface TickTask {
  id: string
  points: number
  kind: 'main' | 'bonus'
  oneTime: boolean
}

/** Adds newer taps to older ones, keeping only the latest per task and day. */
export function mergeTicks(older: TickChange[], newer: TickChange[]): TickChange[] {
  const m = new Map(older.map((c) => [`${c.date}:${c.id}`, c]))
  for (const c of newer) m.set(`${c.date}:${c.id}`, c)
  return [...m.values()]
}

/** The same sums as applyTicks (lib/dal/tracker.ts), which has the final say. */
export function project(base: TickView, taps: TickChange[], rules: { today: string; tasks: TickTask[]; mainOn: Record<string, string[]>; fullDayBonus: number }): TickView {
  const tasks = new Map(rules.tasks.map((t) => [t.id, t]))
  const view: TickView = { ...base, days: { ...base.days } }
  for (const { id, done, date } of taps) {
    const task = tasks.get(id)
    const day = view.days[date]
    if (day && id === NO_AAHANIK) view.days[date] = { ...day, none: done }
    if (!task || !day || day.done.includes(id) === done) continue
    const main = rules.mainOn[date] ?? []
    const isFull = (ids: string[]) => main.length > 0 && main.every((m) => ids.includes(m))
    const next = done ? [...day.done, id] : day.done.filter((x) => x !== id)
    // +1 when this tap completes the day, −1 when it breaks it.
    const full = Number(isFull(next)) - Number(isFull(day.done))
    const points = (done ? task.points : -task.points) + full * rules.fullDayBonus
    view.days[date] = { ...day, done: next, ids: done ? [...day.ids, id] : day.ids.filter((x) => x !== id), points: day.points + points }
    view.rajipo += points
  }
  // "No Aahanik" only stands while nothing is ticked.
  for (const [date, day] of Object.entries(view.days)) if (day.none && day.ids.length) view.days[date] = { ...day, none: false }
  // A day counts for the streak only once every main task on offer that day is done. Reporting
  // "No Aahanik", or ticking only bonus tasks, keeps a record but doesn't extend the streak.
  const isFullDay = (date: string) => {
    const main = rules.mainOn[date] ?? []
    return main.length > 0 && main.every((id) => view.days[date]?.done.includes(id))
  }
  // Back from today (or yesterday, if today isn't a full day yet) until a day that isn't full.
  let date = isFullDay(rules.today) ? rules.today : addDays(rules.today, -1)
  view.streak = 0
  while (isFullDay(date)) {
    view.streak++
    date = addDays(date, -1)
  }
  if (!view.days[date]) view.streak += view.settled
  return view
}

const isTick = (c: unknown): c is TickChange =>
  typeof c === 'object' && c !== null && typeof (c as TickChange).id === 'string' && typeof (c as TickChange).done === 'boolean' && typeof (c as TickChange).date === 'string'

/** Taps kept on the phone until the server confirms them, so closing the app loses nothing. */
export const tickStore = {
  read(key: string): TickChange[] {
    try {
      const kept: unknown = JSON.parse(window.localStorage.getItem(key) ?? '[]')
      return Array.isArray(kept) ? kept.filter(isTick) : []
    } catch {
      return []
    }
  },
  write(key: string, ticks: TickChange[]) {
    try {
      if (ticks.length) window.localStorage.setItem(key, JSON.stringify(ticks))
      else window.localStorage.removeItem(key)
    } catch {
      /* storage blocked: ticks still save, they just can't survive closing the app */
    }
  },
}
