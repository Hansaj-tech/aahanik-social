'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, ProfileTab } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'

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
    <div className="min-h-dvh bg-surface pb-[calc(84px+env(safe-area-inset-bottom))]">
      <main className="mx-auto max-w-md pt-[env(safe-area-inset-top)]">
        <InstallPrompt />
        {children}
      </main>

      {/* Tab bar: always on screen, fixed to the bottom — no hide-on-scroll, no
          separate button to bring it back. */}
      <nav aria-label="Main" className="fixed inset-x-4 bottom-4 z-40 mx-auto max-w-md" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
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
    </div>
  )
}
