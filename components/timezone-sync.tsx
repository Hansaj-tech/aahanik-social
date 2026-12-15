'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { syncTimezoneAction } from '@/app/actions/tracker'

/** Saves the browser's timezone if it changed (e.g. travelling), so "today" and the 3 AM cutoff are right. */
export function TimezoneSync({ saved }: { saved: string }) {
  const router = useRouter()
  useEffect(() => {
    const tz = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (tz && tz !== saved) {
      syncTimezoneAction(tz).then((r) => {
        if (r.ok && r.data.changed) router.refresh()
      })
    }
  }, [saved, router])
  return null
}
