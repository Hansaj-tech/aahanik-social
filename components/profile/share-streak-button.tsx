'use client'

import { useState } from 'react'
import { toast } from 'sonner'
import { shareImage } from '@/lib/share-image'

export function ShareStreakButton({ className }: { className: string }) {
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
      className={className}
    >
      {pending ? 'Preparing…' : 'Share streak'}
    </button>
  )
}
