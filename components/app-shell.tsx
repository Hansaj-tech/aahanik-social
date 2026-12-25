'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, MenuIcon, ProfileTab } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'

/** Scroll distance (px) before a direction change is trusted — ignores the small jitter
 * a touch scroll naturally has, so the bar doesn't flicker open/closed mid-gesture. */
const SCROLL_THRESHOLD = 16
/** How close to the top or bottom of the page counts as "at an edge". */
const EDGE_MARGIN = 24

interface ShellProps {
  /** null while the signed-in person is still loading. */
  username: string | null
  children: React.ReactNode
}

export function AppShell({ username, children }: ShellProps) {
  const pathname = usePathname()
  useEffect(() => trackPath(pathname), [pathname])

  // The tab bar shows at the top or bottom of the page and while scrolling up, and tucks
  // away behind a small menu button while reading further down — tap it to bring the bar
  // back without waiting for a scroll gesture.
  const [open, setOpen] = useState(true)
  const lastY = useRef(0)
  useEffect(() => {
    lastY.current = window.scrollY
    let frame = 0
    // Reading scrollHeight forces a layout recalculation — fine once, but doing it on
    // every scroll-driven animation frame (this listener runs on every page) is the kind
    // of main-thread work that can delay the next tap's event handling. Cache it and
    // only recompute when the page's content height or viewport can actually have
    // changed, not on every frame of an ordinary scroll.
    let maxScroll = 0
    const recalc = () => {
      // visualViewport tracks the real visible height on mobile (same source the rest of
      // this app uses for the on-screen keyboard); window.innerHeight alone jumps as the
      // browser's address bar collapses mid-scroll, which read as a false "near the
      // bottom" edge and made the bar flicker.
      const viewportH = window.visualViewport?.height ?? window.innerHeight
      maxScroll = Math.max(0, document.documentElement.scrollHeight - viewportH)
    }
    recalc()
    const ro = new ResizeObserver(recalc)
    ro.observe(document.body)
    window.addEventListener('resize', recalc)
    window.visualViewport?.addEventListener('resize', recalc)
    const evaluate = () => {
      frame = 0
      // iOS rubber-bands past both ends on an overscroll — clamp so that bounce is never
      // mistaken for the user scrolling further.
      const y = Math.min(Math.max(window.scrollY, 0), maxScroll)
      const atTop = y <= EDGE_MARGIN
      const atBottom = maxScroll - y <= EDGE_MARGIN
      const delta = y - lastY.current
      if (atTop || atBottom) setOpen(true)
      else if (delta > SCROLL_THRESHOLD) setOpen(false)
      else if (delta < -SCROLL_THRESHOLD) setOpen(true)
      // Only move the reference point once a real, threshold-crossing scroll happened —
      // otherwise many small sub-threshold samples during momentum scrolling would each
      // nudge it, letting the bar flip state from an accumulation of jitter instead of an
      // actual directional move.
      if (Math.abs(delta) > SCROLL_THRESHOLD) lastY.current = y
    }
    const onScroll = () => {
      if (frame) return
      frame = requestAnimationFrame(evaluate)
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', onScroll)
      window.removeEventListener('resize', recalc)
      window.visualViewport?.removeEventListener('resize', recalc)
      ro.disconnect()
      if (frame) cancelAnimationFrame(frame)
    }
  }, [])
  // A path change (tapping a tab) always lands back with the bar open.
  useEffect(() => setOpen(true), [pathname])

  const tabs = [
    { href: '/', label: 'Aahanik', icon: AahanikTab, active: pathname === '/' },
    { href: '/leaderboard', label: 'Leaderboard', icon: LeaderboardTab, active: pathname.startsWith('/leaderboard') },
    { href: '/feed', label: 'Feed', icon: FeedTab, active: pathname.startsWith('/feed') || pathname.startsWith('/gun/') },
    { href: username ? `/u/${username}` : '/me', label: 'Profile', icon: ProfileTab, active: pathname === `/u/${username}` || pathname === '/settings' },
  ]

  return (
    <div className="min-h-dvh bg-surface pb-[calc(84px+env(safe-area-inset-bottom))]">
      <main className="mx-auto max-w-md pt-[env(safe-area-inset-top)]">
        <InstallPrompt />
        {children}
      </main>

      {/* Tab bar: floats above the content, inset from the edges. Tucks away while
          scrolling down through the middle of a page, and slides back for a scroll up,
          a tap on the tab (below), or reaching either end of the page. */}
      <nav
        aria-label="Main"
        aria-hidden={!open}
        className={cn(
          'fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md transition-[transform,opacity] duration-200 ease-[var(--ease-out)]',
          open ? 'translate-y-0 opacity-100' : 'pointer-events-none translate-y-20 opacity-0',
        )}
        style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}
      >
        <div className="grid grid-cols-4 items-center gap-1 rounded-full border border-hairline bg-background/90 p-1.5 shadow-lg backdrop-blur-xl">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              // Load the other tabs in full ahead of time, so switching is instant.
              prefetch={username !== null}
              aria-current={t.active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-full py-1.5 text-caption font-medium transition-colors duration-150 ease-[var(--ease-out)] active:scale-[0.96]',
                t.active ? 'bg-brand-700 text-white' : 'text-muted-foreground hover:text-ink',
              )}
            >
              <t.icon aria-hidden weight={t.active ? 'fill' : 'regular'} className="h-5 w-5" />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Stand-in while the bar is tucked away: brings it right back. Inset to the content
          column's own right edge (matching <main>'s max-w-md), not the screen's — on a wide
          viewport the content sits in a centered, phone-width column with space on either
          side, and the button belongs at that column's corner, not off in the empty margin. */}
      <div className="pointer-events-none fixed inset-x-0 bottom-4 z-40 mx-auto flex max-w-md justify-end px-4">
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label="Show navigation"
          aria-hidden={open}
          className={cn(
            'pointer-events-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand-700 text-white shadow-lg transition-[transform,opacity] duration-200 ease-[var(--ease-out)] active:scale-[0.94]',
            open ? 'pointer-events-none translate-y-20 opacity-0' : 'translate-y-0 opacity-100',
          )}
          style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
        >
          <MenuIcon aria-hidden className="h-5 w-5" />
        </button>
      </div>
    </div>
  )
}
