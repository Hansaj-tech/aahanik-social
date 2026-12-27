'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { PenLine } from '@/components/icons'
import { cn } from '@/lib/utils'

/** The feed's main action, above the tab bar. Shrinks to a round button while scrolling down so posts stay tappable. */
export function WriteButton() {
  const [small, setSmall] = useState(false)
  useEffect(() => {
    let last = window.scrollY
    const onScroll = () => {
      const y = Math.max(0, window.scrollY)
      if (Math.abs(y - last) < 8) return
      setSmall(y > last && y > 40)
      last = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-[calc(96px+env(safe-area-inset-bottom))] z-30">
      <div className="mx-auto flex max-w-lg justify-end px-4">
        <Link
          href="/gun/new"
          aria-label="Write a ગુણ"
          className="pointer-events-auto inline-flex h-14 items-center rounded-full bg-orange-500 px-[18px] text-body font-medium text-white shadow-[0_12px_24px_-8px_rgba(245,166,35,0.5)] transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.97] dark:bg-genda"
        >
          <PenLine className="h-5 w-5 shrink-0" />
          <span
            className={cn(
              'grid transition-[grid-template-columns,opacity] duration-200 ease-[var(--ease-out)] motion-reduce:transition-none',
              small ? 'grid-cols-[0fr] opacity-0' : 'grid-cols-[1fr] opacity-100',
            )}
          >
            <span className="overflow-hidden whitespace-nowrap">
              <span className="pl-2 pr-1">Write a ગુણ</span>
            </span>
          </span>
        </Link>
      </div>
    </div>
  )
}
