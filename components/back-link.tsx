'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from '@/components/icons'
import { canGoBack } from '@/lib/nav-stack'

/** Returns to the page you came from; on a direct visit it goes to `fallback`.
 * `iconOnly` is just the arrow, to sit in one row with the page title. */
export function BackLink({ fallback, iconOnly = false }: { fallback: string; iconOnly?: boolean }) {
  const router = useRouter()
  return (
    <Link
      href={fallback}
      onClick={(e) => {
        if (!canGoBack() || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        router.back()
      }}
      aria-label={iconOnly ? 'Back' : undefined}
      className={
        iconOnly
          ? // 44 to tap; the margins put the arrow itself on the page's edge, 8 to 12 from the title.
            '-ml-4 -mr-2 flex h-11 w-11 shrink-0 items-center justify-center text-ink transition-opacity duration-150 active:opacity-60'
          : 'ml-1 inline-flex h-12 items-center gap-1 px-3 text-body text-muted-foreground transition-colors hover:text-foreground'
      }
    >
      <ChevronLeft aria-hidden className={iconOnly ? 'h-7 w-7' : 'h-5 w-5'} />
      {!iconOnly && 'Back'}
    </Link>
  )
}
