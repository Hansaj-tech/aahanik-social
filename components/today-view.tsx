'use client'

import { useCallback, useState } from 'react'
import { Dashboard } from '@/components/dashboard'
import { TaskList } from '@/components/task-list'

export function TodayView({ rajipo, streak }: { rajipo: number; streak: number }) {
  const [todaysPoints, setTodaysPoints] = useState(0)
  const onPoints = useCallback((p: number) => setTodaysPoints(p), [])
  return (
    <>
      <div className="mb-6">
        <Dashboard todaysPoints={todaysPoints} wallet={rajipo} streak={streak} />
      </div>
      <TaskList onPoints={onPoints} />
    </>
  )
}
