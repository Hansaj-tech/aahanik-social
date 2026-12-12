'use client'

import { useState } from 'react'
import { CheckCircle2 } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { markReadAction } from '@/app/actions/chaturmas'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'

interface MarkAsReadButtonProps {
  dateKey: string
  day: number
  textId: string
  isRead: boolean
  strings: ChaturmasStrings
  onMarked?: () => void
}

export function MarkAsReadButton({ dateKey, day, textId, isRead, strings, onMarked }: MarkAsReadButtonProps) {
  const [saving, setSaving] = useState(false)

  const handleClick = async () => {
    if (isRead || saving) return
    setSaving(true)
    const res = await markReadAction(textId, day, dateKey)
    setSaving(false)
    if (res.ok) onMarked?.()
    else toast.error(res.error)
  }

  if (isRead) {
    return (
      <Button variant="outline" disabled className="gap-2">
        <CheckCircle2 className="h-4 w-4 text-primary" />
        {strings.alreadyRead}
      </Button>
    )
  }

  return (
    <Button onClick={handleClick} disabled={saving} className="gap-2">
      {saving ? strings.savingRead : strings.markAsRead}
    </Button>
  )
}
