'use client'

import { useEffect, useState, useTransition } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { CheckCircle2, Circle, Send } from 'lucide-react'
import { toast } from 'sonner'
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { getTodayAction, submitDayAction, toggleTaskAction } from '@/app/actions/daily'
import { POINTS_PER_TASK, TASK_NAMES } from '@/lib/constants'
import { todayKey } from '@/lib/date'

type Task = (typeof TASK_NAMES)[number]

const listVariants = { hidden: { opacity: 0 }, visible: { opacity: 1, transition: { staggerChildren: 0.04 } } }
const itemVariants = { hidden: { x: -16, opacity: 0 }, visible: { x: 0, opacity: 1 } }

export function TaskList({ onPoints }: { onPoints: (points: number) => void }) {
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
        onPoints(res.data.submitted ? res.data.pointsAwarded : 0)
      } else {
        setTasks({})
        toast.error(res.error)
      }
    })
  }, [dateKey, onPoints])

  const completed = TASK_NAMES.filter((t) => tasks?.[t]).length
  const allDone = completed === TASK_NAMES.length

  const toggle = async (task: Task) => {
    if (!tasks || submitted) return
    const done = !tasks[task]
    setTasks({ ...tasks, [task]: done })
    const res = await toggleTaskAction({ date: dateKey, task, done })
    if (!res.ok) {
      setTasks((t) => ({ ...t, [task]: !done }))
      toast.error(res.error)
    }
  }

  const submit = () =>
    startSubmit(async () => {
      const res = await submitDayAction(dateKey)
      if (res.ok) {
        setSubmitted(true)
        setPoints(res.data.points)
        onPoints(res.data.points)
        router.refresh()
      } else toast.error(res.error)
    })

  return (
    <Card className="overflow-hidden">
      <CardHeader className="border-b border-border bg-muted/50">
        <div className="flex items-center justify-between">
          <div>
            <CardTitle className="text-xl">Daily Aahanik</CardTitle>
            <CardDescription className="mt-1">Complete your daily activities to earn Rajipo</CardDescription>
          </div>
          <div className="rounded-full bg-primary/10 px-3 py-1 text-sm font-medium text-primary">
            {completed}/{TASK_NAMES.length}
          </div>
        </div>
      </CardHeader>

      <CardContent className="p-0">
        {tasks === null ? (
          <div className="flex flex-col gap-3 p-6">
            {TASK_NAMES.map((t) => (
              <Skeleton key={t} className="h-8 w-full" />
            ))}
          </div>
        ) : (
          <motion.ul variants={listVariants} initial="hidden" animate="visible" className="divide-y divide-border">
            {TASK_NAMES.map((name) => {
              const done = !!tasks[name]
              return (
                <motion.li key={name} variants={itemVariants}>
                  <button
                    type="button"
                    onClick={() => toggle(name)}
                    disabled={submitted}
                    aria-pressed={done}
                    className="group flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-muted/50 disabled:cursor-default"
                  >
                    {done ? (
                      <CheckCircle2 className="h-6 w-6 shrink-0 text-primary" />
                    ) : (
                      <Circle className="h-6 w-6 shrink-0 text-muted-foreground group-hover:text-primary/60" />
                    )}
                    <span className={`flex-1 text-base ${done ? 'text-muted-foreground line-through' : 'text-foreground'}`}>{name}</span>
                    <span className={`text-sm ${done ? 'text-primary' : 'text-muted-foreground'}`}>+{POINTS_PER_TASK}</span>
                  </button>
                </motion.li>
              )
            })}
          </motion.ul>
        )}

        <div className="border-t border-border bg-muted/30 p-6">
          {submitted ? (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="flex flex-col items-center gap-2 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/20">
                <CheckCircle2 className="h-6 w-6 text-primary" />
              </div>
              <p className="font-medium text-foreground">Today&apos;s Aahanik submitted!</p>
              <p className="text-sm text-muted-foreground">
                You earned <span className="font-bold text-primary">{points}</span> Rajipo today{allDone && ' 🎉'}
              </p>
            </motion.div>
          ) : (
            <Button onClick={submit} disabled={submitting || tasks === null || completed === 0} className="w-full gap-2" size="lg">
              <Send className="h-4 w-4" />
              {submitting ? 'Submitting…' : "Submit Today's Aahanik"}
            </Button>
          )}
        </div>
      </CardContent>
    </Card>
  )
}
