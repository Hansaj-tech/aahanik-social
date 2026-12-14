'use client'

import { useEffect, useState, useTransition } from 'react'
import Image from 'next/image'
import { useRouter } from 'next/navigation'
import { Check, Flame } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Mala } from '@/components/mala'
import { getTodayAction, submitDayAction, toggleTaskAction } from '@/app/actions/daily'
import { POINTS_PER_TASK, TASK_NAMES } from '@/lib/constants'
import { todayKey } from '@/lib/date'
import { cn } from '@/lib/utils'

type Task = (typeof TASK_NAMES)[number]

// The day's practices in the order they happen. Bead order on the mala follows TASK_NAMES.
const GROUPS: { title: string; tasks: Task[] }[] = [
  { title: 'Aarti', tasks: ['Morning Aarti', 'Evening Aarti'] },
  { title: 'Mansi', tasks: ['1st Mansi', '2nd Mansi', '3rd Mansi'] },
  { title: 'Vanchan and shravan', tasks: ['Vachnamrut Vanchan', 'Swamini Vato Nu Vanchan', 'Nitya Prerna Shravan'] },
  { title: 'Chesta and pooja', tasks: ['Chesta', 'Pooja'] },
]

export function TodayView({ firstName, rajipo, streak }: { firstName: string; rajipo: number; streak: number }) {
  const router = useRouter()
  const [dateKey] = useState(() => todayKey())
  const [tasks, setTasks] = useState<Record<string, boolean> | null>(null)
  const [submitted, setSubmitted] = useState(false)
  const [points, setPoints] = useState(0)
  const [submitting, startSubmit] = useTransition()

  useEffect(() => {
    getTodayAction(dateKey).then((res) => {
      if (res.ok) {
        setTasks(res.data.tasks)
        setSubmitted(res.data.submitted)
        setPoints(res.data.pointsAwarded)
      } else {
        setTasks({})
        toast.error(res.error)
      }
    })
  }, [dateKey])

  const done = TASK_NAMES.map((t) => !!tasks?.[t])
  const count = done.filter(Boolean).length
  const loading = tasks === null

  const toggle = async (task: Task) => {
    if (!tasks || submitted) return
    const next = !tasks[task]
    setTasks({ ...tasks, [task]: next })
    const res = await toggleTaskAction({ date: dateKey, task, done: next })
    if (!res.ok) {
      setTasks((t) => ({ ...t, [task]: !next }))
      toast.error(res.error)
    }
  }

  const submit = () =>
    startSubmit(async () => {
      const res = await submitDayAction(dateKey)
      if (res.ok) {
        setSubmitted(true)
        setPoints(res.data.points)
        toast.success(`Submitted. You earned ${res.data.points} Rajipo today.`)
        router.refresh()
      } else toast.error(res.error)
    })

  const dateLabel = new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long' })

  return (
    <>
      <section className="px-4 pt-6">
        <h1 className="text-[34px] font-extrabold">Jai Swaminarayan, {firstName}</h1>
        <p className="mt-1 text-muted-foreground">{dateLabel}</p>

        <div className="mt-6 flex flex-col items-center">
          <Mala done={done} size={248}>
            <Image
              src="/mahant-swami.png"
              alt="Mahant Swami Maharaj"
              width={112}
              height={112}
              className="h-[112px] w-[112px] rounded-full object-cover ring-4 ring-white"
              priority
            />
          </Mala>
          <p className="mt-1 font-display text-[28px] font-extrabold leading-none" aria-live="polite">
            {loading ? ' ' : `${count} of ${TASK_NAMES.length}`}
          </p>
          <div className="mt-3 flex items-center gap-5 text-[15px] text-muted-foreground">
            <span className="inline-flex items-center gap-1.5">
              <Flame className="h-4 w-4 fill-genda text-genda" />
              <span>
                <strong className="font-extrabold text-foreground">{streak}</strong>-day streak
              </span>
            </span>
            <span>
              <strong className="font-extrabold text-foreground">{rajipo.toLocaleString('en-IN')}</strong> Rajipo
            </span>
          </div>
        </div>
      </section>

      <section aria-label="Today’s tasks" className="mt-6">
        {GROUPS.map((g) => (
          <div key={g.title} className="border-t border-stone">
            <h2 className="px-4 pb-1 pt-4 text-[17px] font-extrabold text-muted-foreground">{g.title}</h2>
            <ul>
              {g.tasks.map((name) => {
                const isDone = !!tasks?.[name]
                return (
                  <li key={name}>
                    <button
                      type="button"
                      onClick={() => toggle(name)}
                      disabled={submitted || loading}
                      aria-pressed={isDone}
                      className="flex min-h-14 w-full items-center gap-3 px-4 text-left transition-colors hover:bg-muted/60 disabled:cursor-default disabled:hover:bg-transparent"
                    >
                      <span
                        className={cn(
                          'flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors',
                          isDone ? 'border-[#c97806] bg-genda text-white' : 'border-[#d8c8bf] bg-white',
                        )}
                      >
                        {isDone && <Check className="h-4 w-4" strokeWidth={3} />}
                      </span>
                      <span className={cn('flex-1 text-[17px]', isDone && 'text-muted-foreground')}>{name}</span>
                      <span className={cn('text-[14px] tabular-nums', isDone ? 'font-semibold text-[#b86e00]' : 'text-muted-foreground')}>
                        +{POINTS_PER_TASK}
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          </div>
        ))}
      </section>

      <div className="sticky bottom-[calc(72px+env(safe-area-inset-bottom))] z-20 border-t border-stone bg-white px-4 py-3 sm:bottom-0">
        {submitted ? (
          <p className="flex min-h-12 items-center gap-2 text-[16px]">
            <Check className="h-5 w-5 text-[#b86e00]" strokeWidth={3} />
            Submitted for today. You earned <strong className="font-extrabold">{points} Rajipo</strong>.
          </p>
        ) : (
          <Button onClick={submit} disabled={submitting || loading || count === 0} className="h-12 w-full rounded-full text-[16px] font-semibold">
            {submitting ? 'Submitting…' : count === 0 ? 'Tick a task to submit' : `Submit today’s Aahanik (${count * POINTS_PER_TASK} Rajipo)`}
          </Button>
        )}
        {!submitted && count > 0 && (
          <p className="mt-2 text-center text-[13px] text-muted-foreground">You can’t change today after submitting.</p>
        )}
      </div>
    </>
  )
}
