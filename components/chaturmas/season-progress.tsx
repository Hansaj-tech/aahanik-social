'use client'

import { ProgressBarBase } from '@/components/base/progress-indicators/progress-indicators'

interface SeasonProgressProps {
  currentDay: number | null
  totalDays: number
  label: string
  dayLabel: string
  inactiveLabel: string
}

export function SeasonProgress({ currentDay, totalDays, label, dayLabel, inactiveLabel }: SeasonProgressProps) {
  const pct = currentDay && totalDays > 0 ? Math.min(100, Math.round((currentDay / totalDays) * 100)) : 0

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between text-caption">
        <span className="font-medium text-foreground">{label}</span>
        <span className="text-muted-foreground">
          {currentDay ? `${dayLabel} ${currentDay} / ${totalDays}` : inactiveLabel}
        </span>
      </div>
      <ProgressBarBase value={pct} progressClassName="bg-brand-700" />
    </div>
  )
}
