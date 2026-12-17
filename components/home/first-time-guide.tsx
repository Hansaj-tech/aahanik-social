'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/base/buttons/button'
import { StreakIcon, FullDayIcon } from '@/components/icons'
import { acknowledgeFirstTimeGuideAction } from '@/app/actions/tracker'

export function FirstTimeGuide() {
  const [dismissed, setDismissed] = useState(false)
  const [pending, start] = useTransition()
  if (dismissed) return null

  return (
    <div className="mb-3 flex flex-col gap-3 rounded-2xl bg-secondary_alt px-4 py-3 text-body">
      <p className="font-medium">A quick guide</p>
      <p className="text-muted-foreground">
        <strong className="text-ink">Rajipo</strong> is the total points you earn for each task you tick.
      </p>
      <p className="flex items-center gap-2 text-muted-foreground">
        <StreakIcon className="h-4 w-4 shrink-0 text-genda" />
        <span>
          Your <strong className="text-ink">streak</strong> is the days in a row with every Aahanik task done.
        </span>
      </p>
      <p className="flex items-center gap-2 text-muted-foreground">
        <FullDayIcon className="h-4 w-4 shrink-0 text-genda" />
        <span>
          The <strong className="text-ink">gold seal</strong> marks a day you completed every Aahanik task.
        </span>
      </p>
      <Button
        size="sm"
        color="tertiary"
        isDisabled={pending}
        className="self-end"
        onPress={() => {
          setDismissed(true)
          start(async () => {
            await acknowledgeFirstTimeGuideAction()
          })
        }}
      >
        Got it</Button>
    </div>
  )
}
