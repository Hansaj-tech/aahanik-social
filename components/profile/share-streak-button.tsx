'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { Share } from '@/components/icons'
import { shareImage } from '@/lib/share-image'

export function ShareStreakButton() {
  const [pending, setPending] = useState(false)

  const share = async () => {
    setPending(true)
    const ok = await shareImage('/api/share-card/me?variant=week', 'aahanik-streak.png', 'My Aahanik streak')
    setPending(false)
    if (!ok) toast.error('Could not share right now')
  }

  return (
    <button
      type="button"
      onClick={share}
      disabled={pending}
      className="mt-3 flex h-10 items-center gap-2 rounded-full bg-surface px-4 text-body font-medium text-ink transition-[background-color,transform] duration-150 active:scale-[0.97] disabled:opacity-60"
    >
      <Share className="h-4 w-4" />
      {pending ? 'Preparing…' : 'Share my streak'}
    </button>
  )
}
