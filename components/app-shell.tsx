'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, MenuIcon, ProfileTab } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'

/** Scroll distance (px) before a direction change is trusted — ignores jitter and
 * momentum overshoot at the very top/bottom. */
const SCROLL_THRESHOLD = 8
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
    const onScroll = () => {
      const y = window.scrollY
      const atTop = y <= EDGE_MARGIN
      const atBottom = y + window.innerHeight >= document.documentElement.scrollHeight - EDGE_MARGIN
      const delta = y - lastY.current
      if (atTop || atBottom) setOpen(true)
      else if (delta > SCROLL_THRESHOLD) setOpen(false)
      else if (delta < -SCROLL_THRESHOLD) setOpen(true)
      if (Math.abs(delta) > SCROLL_THRESHOLD) lastY.current = y
    }
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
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
      <main className="mx-auto max-w-2xl pt-[env(safe-area-inset-top)]">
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
        <div className="grid grid-cols-4 gap-1 rounded-full bg-ink p-1.5 shadow-lg">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              // Load the other tabs in full ahead of time, so switching is instant.
              prefetch={username !== null}
              aria-current={t.active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-0.5 rounded-full py-2 text-caption font-medium transition-[color,background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.94]',
                t.active ? 'bg-brand-700 text-white' : 'text-white/60 hover:text-white/85',
              )}
            >
              <t.icon aria-hidden weight={t.active ? 'fill' : 'regular'} className="h-5 w-5" />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>

      {/* Stand-in while the bar is tucked away: brings it right back. */}
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Show navigation"
        aria-hidden={open}
        className={cn(
          'fixed bottom-4 right-4 z-40 flex h-12 w-12 items-center justify-center rounded-full bg-ink text-white shadow-lg transition-[transform,opacity] duration-200 ease-[var(--ease-out)] active:scale-[0.94]',
          open ? 'pointer-events-none translate-y-20 opacity-0' : 'translate-y-0 opacity-100',
        )}
        style={{ marginBottom: 'env(safe-area-inset-bottom)' }}
      >
        <MenuIcon aria-hidden className="h-5 w-5" />
      </button>
    </div>
  )
}
