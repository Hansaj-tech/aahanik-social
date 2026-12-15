'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, ProfileTab } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'

interface ShellProps {
  /** null while the signed-in person is still loading. */
  username: string | null
  children: React.ReactNode
}

export function AppShell({ username, children }: ShellProps) {
  const pathname = usePathname()
  useEffect(() => trackPath(pathname), [pathname])
  const tabs = [
    { href: '/', label: 'Aahanik', icon: AahanikTab, active: pathname === '/' },
    { href: '/leaderboard', label: 'Leaderboard', icon: LeaderboardTab, active: pathname.startsWith('/leaderboard') },
    { href: '/feed', label: 'Feed', icon: FeedTab, active: pathname.startsWith('/feed') || pathname.startsWith('/gun/') },
    { href: username ? `/u/${username}` : '/me', label: 'Profile', icon: ProfileTab, active: pathname === `/u/${username}` || pathname === '/settings' },
  ]

  return (
    <div className="min-h-dvh bg-surface pb-[calc(64px+env(safe-area-inset-bottom))]">
      <main className="mx-auto max-w-2xl pt-[env(safe-area-inset-top)]">{children}</main>

      {/* Tab bar, docked to the bottom edge */}
      <nav
        aria-label="Main"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-white/80 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl backdrop-saturate-150 [@media(prefers-reduced-transparency:reduce)]:bg-white"
      >
        <div className="mx-auto grid h-16 max-w-md grid-cols-4">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              // Load the other tabs in full ahead of time, so switching is instant.
              prefetch={username !== null}
              aria-current={t.active ? 'page' : undefined}
              className={cn(
                'flex flex-col items-center justify-center gap-1 text-caption font-medium transition-[color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.94]',
                t.active ? 'text-ink' : 'text-muted-foreground',
              )}
            >
              <t.icon aria-hidden weight={t.active ? 'fill' : 'regular'} className="h-6 w-6" />
              {t.label}
            </Link>
          ))}
        </div>
      </nav>
    </div>
  )
}
