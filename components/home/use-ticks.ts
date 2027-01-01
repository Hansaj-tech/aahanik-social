'use client'

import { useEffect, useMemo, useRef, useState } from 'react'
import { unstable_isUnrecognizedActionError as isOutdatedPage } from 'next/navigation'
import { toast } from 'sonner'
import { leaveHomeAction, saveTicksAction } from '@/app/actions/tracker'
import type { TrackerState } from '@/lib/dal/tracker'
import { mergeTicks, NO_AAHANIK, project, tickStore, type TickChange, type TickDay, type TickView } from '@/lib/ticks'

/** Taps are sent together once nobody has tapped for this long. */
const GAP = 3000
/** With no signal, how long until the next try. Coming back online tries at once. */
const RETRY = 20_000

const confirmedBy = (t: TrackerState): TickView => ({
  days: {
    [t.date]: { done: t.done, ids: t.ids, points: t.todayPoints, none: t.none },
    ...Object.fromEntries(t.pastDays.map((p) => [p.date, p])),
  },
  streaks: t.streaks,
  rajipo: t.rajipo,
  settled: t.settled,
  streak: t.streak,
})

const isOn = (day: TickDay | undefined, id: string) => !!day && (id === NO_AAHANIK ? day.none : day.done.includes(id))

/**
 * Ticking, phone first: a tap changes the screen straight away and is kept on the phone, and a
 * group of taps is saved to the server in one go. `onSaved` gets the server's new Rajipo total.
 */
export function useTicks({ initial, fullDayBonus, storageKey, onSaved }: { initial: TrackerState; fullDayBonus: number; storageKey: string; onSaved: (rajipo: number) => void }) {
  const [confirmed, setConfirmed] = useState(() => confirmedBy(initial))
  const [queue, setQueue] = useState<{ sending: TickChange[]; waiting: TickChange[] }>({ sending: [], waiting: [] })
  const [seen, setSeen] = useState(initial)
  if (seen !== initial) {
    setSeen(initial)
    setConfirmed(confirmedBy(initial))
  }

  const rules = useMemo(() => {
    const main = initial.activities.filter((a) => a.kind === 'main').map((a) => a.id)
    const mainOn: Record<string, string[]> = { [initial.date]: main }
    for (const p of initial.pastDays) {
      const open = new Set(p.available)
      mainOn[p.date] = main.filter((id) => open.has(id))
    }
    return { today: initial.date, tasks: initial.activities, mainOn, fullDayBonus }
  }, [initial, fullDayBonus])
  // `seen` is behind for one pass when a new day arrives; show the new day even then.
  const base = seen === initial ? confirmed : confirmedBy(initial)
  const view = useMemo(() => project(base, [...queue.sending, ...queue.waiting], rules), [base, queue, rules])

  // The queue as it is this instant, for code that runs after a render or an answer.
  const now = useRef(queue)
  const update = (next: typeof queue) => {
    now.current = next
    setQueue(next)
    tickStore.write(storageKey, mergeTicks(next.sending, next.waiting))
  }

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  /** Something was saved, so remembered pages (leaderboard, profile, this one) are out of date. */
  const changed = useRef(false)
  const toldOffline = useRef(false)

  const sendIn = (ms: number) => {
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => void latest.current.send(), ms)
  }

  const send = async () => {
    if (timer.current) clearTimeout(timer.current)
    if (now.current.sending.length || !now.current.waiting.length) return
    update({ sending: now.current.waiting, waiting: [] })
    let res: Awaited<ReturnType<typeof saveTicksAction>>
    try {
      res = await saveTicksAction(now.current.sending)
    } catch (e) {
      // Never reached the server. Keep the taps and try again later.
      update({ sending: [], waiting: mergeTicks(now.current.sending, now.current.waiting) })
      if (isOutdatedPage(e)) {
        toast.error('Aahanik was just updated. Refresh the page to save your ticks.')
        return
      }
      if (!toldOffline.current)
        toast(
          navigator.onLine
            ? 'Your ticks are kept on this phone, but aren’t saved yet. If this keeps happening, reload the page.'
            : 'No connection. Your ticks are kept on this phone and will save when you’re back online.',
        )
      toldOffline.current = true
      sendIn(RETRY)
      return
    }
    toldOffline.current = false
    if (res.ok) {
      const { days, streaks, rajipo, streak, rejected } = res.data
      changed.current = true
      setConfirmed((c) => ({ ...c, days: { ...c.days, ...days }, streaks: { ...c.streaks, ...streaks }, rajipo, streak }))
      if (rejected.length) toast.error(rejected[0].error)
      latest.current.onSaved(rajipo)
    } else toast.error(res.error)
    // Saved or refused, these are settled. The screen now shows the server's answer plus newer taps.
    update({ sending: [], waiting: now.current.waiting })
    if (now.current.waiting.length) sendIn(GAP)
  }

  const tick = (id: string, date: string) => {
    const done = !isOn(view.days[date], id)
    update({ sending: now.current.sending, waiting: mergeTicks(now.current.waiting, [{ id, done, date }]) })
    sendIn(GAP)
  }

  const latest = useRef({ send, onSaved })
  latest.current = { send, onSaved }

  useEffect(() => {
    // Taps from last time that never got confirmed, e.g. the app was closed too soon.
    const { days } = confirmedBy(initial)
    const kept = tickStore.read(storageKey).filter((c) => days[c.date] && isOn(days[c.date], c.id) !== c.done)
    update({ sending: [], waiting: mergeTicks(kept, now.current.waiting) })
    if (kept.length) sendIn(0)

    const sendNow = () => void latest.current.send()
    const onHide = () => document.visibilityState === 'hidden' && sendNow()
    window.addEventListener('online', sendNow)
    document.addEventListener('visibilitychange', onHide)
    return () => {
      window.removeEventListener('online', sendNow)
      document.removeEventListener('visibilitychange', onHide)
      if (timer.current) clearTimeout(timer.current)
      // Leaving home: save what's left and let the other pages catch up. Moving to another page
      // makes Next.js drop the answer to a save still on its way, so that goes along again
      // (repeating a change is harmless).
      const left = mergeTicks(now.current.sending, now.current.waiting)
      now.current = { sending: [], waiting: [] }
      if (!changed.current && !left.length) return
      const sent = JSON.stringify(left)
      leaveHomeAction(left).then(
        () => {
          if (JSON.stringify(tickStore.read(storageKey)) === sent) tickStore.write(storageKey, [])
        },
        () => {
          /* no signal: still on the phone, and sent next time home opens */
        },
      )
    }
    // Once per visit to home.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  return { view, tick }
}
