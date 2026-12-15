'use client'

import { useState, useTransition } from 'react'
import { Button } from '@/components/base/buttons/button'
import { acknowledgeLogsNoticeAction } from '@/app/actions/tracker'

export function LogsNotice() {
  const [dismissed, setDismissed] = useState(false)
  const [pending, start] = useTransition()
  if (dismissed) return null

  return (
    <div className="mb-3 flex items-center gap-3 rounded-2xl bg-secondary_alt px-4 py-3 text-body">
      <p className="flex-1 text-muted-foreground">Your Kshetra admin can see your daily Aahanik log, to help and encourage you.</p>
      <Button
        size="sm"
        color="tertiary"
        isDisabled={pending}
        onPress={() => {
          setDismissed(true)
          start(async () => {
            await acknowledgeLogsNoticeAction()
          })
        }}
      >
        Got it</Button>
    </div>
  )
}
