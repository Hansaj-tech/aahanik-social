'use client'

import { useCallback, useEffect, useState } from 'react'
import { getProgressAction, getReadingAction } from '@/app/actions/chaturmas'
import type { ChaturmasReading } from './chaturmas'

export function useReading(textId: string | null, day: number | null) {
  const [reading, setReading] = useState<ChaturmasReading | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    if (!textId || !day) {
      setReading(null)
      setLoading(false)
      return
    }
    let cancelled = false
    setLoading(true)
    getReadingAction(textId, day)
      .then((r) => {
        if (!cancelled) setReading(r.ok ? r.data : null)
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [textId, day])

  return { reading, loading }
}

export function useChaturmasProgress(textId: string | null) {
  const [completedDays, setCompletedDays] = useState<number[]>([])
  const [version, setVersion] = useState(0)

  useEffect(() => {
    if (!textId) {
      setCompletedDays([])
      return
    }
    let cancelled = false
    getProgressAction(textId).then((r) => {
      if (!cancelled) setCompletedDays(r.ok ? r.data : [])
    })
    return () => {
      cancelled = true
    }
  }, [textId, version])

  const refresh = useCallback(() => setVersion((v) => v + 1), [])
  return { completedDays, refresh }
}
