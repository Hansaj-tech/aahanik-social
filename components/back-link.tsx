'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { ChevronLeft } from '@/components/icons'
import { canGoBack } from '@/lib/nav-stack'

/** Returns to the page you came from; on a direct visit it goes to `fallback`. */
export function BackLink({ fallback }: { fallback: string }) {
  const router = useRouter()
  return (
    <Link
      href={fallback}
      onClick={(e) => {
        if (!canGoBack() || e.metaKey || e.ctrlKey || e.shiftKey) return
        e.preventDefault()
        router.back()
      }}
      className="ml-1 inline-flex h-12 items-center gap-1 px-3 text-body text-muted-foreground transition-colors hover:text-foreground"
    >
      <ChevronLeft aria-hidden className="h-5 w-5" />
      Back
    </Link>
  )
}
