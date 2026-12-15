'use client'

import { useState } from 'react'
import { Check } from '@/components/icons'
import { toast } from 'sonner'
import { Button } from '@/components/base/buttons/button'
import { markReadAction } from '@/app/actions/chaturmas'
import type { ChaturmasStrings } from '@/lib/chaturmas-i18n'

interface MarkAsReadButtonProps {
  day: number
  textId: string
  isRead: boolean
  strings: ChaturmasStrings
  onMarked?: () => void
}

export function MarkAsReadButton({ day, textId, isRead, strings, onMarked }: MarkAsReadButtonProps) {
  const [saving, setSaving] = useState(false)

  const handleClick = async () => {
    if (isRead || saving) return
    setSaving(true)
    const res = await markReadAction(textId, day)
    setSaving(false)
    if (res.ok) onMarked?.()
    else toast.error(res.error)
  }

  if (isRead) {
    return (
      <Button color="secondary" isDisabled className="w-full gap-2" iconLeading={Check}>{strings.alreadyRead}</Button>
    )
  }

  return (
    <Button onPress={handleClick} isDisabled={saving} className="w-full gap-2">
      {saving ? strings.savingRead : strings.markAsRead}</Button>
  )
}
