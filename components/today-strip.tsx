'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { ChevronRight } from 'lucide-react'
import { Mala } from '@/components/mala'
import { getTodayAction } from '@/app/actions/daily'
import { TASK_NAMES } from '@/lib/constants'
import { todayKey } from '@/lib/date'

/** Today's progress at a glance, at the top of the feed. */
export function TodayStrip() {
  const [state, setState] = useState<{ done: boolean[]; submitted: boolean } | null>(null)

  useEffect(() => {
    getTodayAction(todayKey()).then((res) => {
      if (res.ok) setState({ done: TASK_NAMES.map((t) => !!res.data.tasks[t]), submitted: res.data.submitted })
    })
  }, [])

  const done = state?.done ?? TASK_NAMES.map(() => false)
  const count = done.filter(Boolean).length
  const text = !state
    ? 'Your Aahanik today'
    : state.submitted
      ? 'Today’s Aahanik is submitted'
      : count === 0
        ? 'Start today’s Aahanik'
        : `${count} of ${TASK_NAMES.length} done today`

  return (
    <Link href="/" className="flex items-center gap-4 border-b border-stone px-4 py-3 hover:bg-muted/60">
      <Mala done={done} size={52} />
      <div className="min-w-0 flex-1">
        <p className="font-display text-[18px] font-extrabold leading-tight">{text}</p>
        <p className="text-[14px] text-muted-foreground">{state?.submitted ? 'See your streak and Rajipo' : 'Tick off what you’ve done'}</p>
      </div>
      <ChevronRight className="h-5 w-5 text-muted-foreground" />
    </Link>
  )
}
