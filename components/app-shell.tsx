'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, ProfileTab } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'
import { AppHeader } from '@/components/app-header'
import { useDesignPref, DesignToggle } from '@/components/design-pref'

interface ShellProps {
  /** null while the signed-in person is still loading. */
  username: string | null
  /** The rest of the header's data — also null while loading. Kept as one bundle
   * rather than separate optional props, since they only ever arrive together. */
  me: { displayName: string; avatarUrl: string | null; kshetra: string; isAdmin: boolean; needsAttention: boolean } | null
  children: React.ReactNode
}

export function AppShell({ username, me, children }: ShellProps) {
  const pathname = usePathname()
  useEffect(() => trackPath(pathname), [pathname])
  const [designPref] = useDesignPref()
  const showHeader = username !== null && me !== null && designPref === 'new'

  const tabs = [
    { href: '/', label: 'Aahanik', icon: AahanikTab, active: pathname === '/' },
    { href: '/leaderboard', label: 'Leaderboard', icon: LeaderboardTab, active: pathname.startsWith('/leaderboard') },
    { href: '/feed', label: 'Feed', icon: FeedTab, active: pathname.startsWith('/feed') || pathname.startsWith('/gun/') },
    { href: username ? `/u/${username}` : '/me', label: 'Profile', icon: ProfileTab, active: pathname === `/u/${username}` || pathname === '/settings' },
  ]

  return (
    // The sibling app's page background is a warm tinted orange-50/70, not the plainer
    // --surface cream — visible in every gap between cards, so a flat recolor here (not a
    // one-off card fix) is what actually closes that "background colour" gap.
    <div className={cn('min-h-dvh pb-[calc(88px+env(safe-area-inset-bottom))]', designPref === 'new' ? 'bg-orange-50/70 dark:bg-surface' : 'bg-surface')}>
      {showHeader && me && (
        <AppHeader
          username={username!}
          displayName={me.displayName}
          avatarUrl={me.avatarUrl}
          kshetra={me.kshetra}
          isAdmin={me.isAdmin}
          needsAttention={me.needsAttention}
        />
      )}
      {/* max-w-lg (512px), not max-w-md (448px), when "New" — matches the sibling app's own
          container width (its main is max-w-lg mx-auto). Classic keeps the live max-w-md. */}
      <main className={cn('mx-auto', designPref === 'new' ? 'max-w-lg' : 'max-w-md', !showHeader && 'pt-[env(safe-area-inset-top)]')}>
        <InstallPrompt />
        {children}
      </main>

      {/* Temporary comparison switch — Home is the only page with two layouts right now. */}
      {pathname === '/' && <DesignToggle />}

      {/* Tab bar: a single minimal floating pill, icons only, no label text, no
          separate button beside it — always on screen, no hide-on-scroll. */}
      <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
        <nav aria-label="Main" className="flex items-center gap-1 rounded-full bg-background p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
          {tabs.map((t) => (
            <Link
              key={t.href}
              href={t.href}
              // Load the other tabs in full ahead of time, so switching is instant.
              prefetch={username !== null}
              aria-current={t.active ? 'page' : undefined}
              className={cn(
                'flex h-11 min-w-11 items-center justify-center rounded-full px-4 transition-colors duration-150 ease-[var(--ease-out)] active:scale-[0.96]',
                t.active ? 'bg-genda-soft text-genda-deep' : 'text-muted-foreground hover:text-ink',
              )}
            >
              <t.icon aria-hidden weight={t.active ? 'fill' : 'regular'} className="h-5 w-5" />
              <span className="sr-only">{t.label}</span>
            </Link>
          ))}
        </nav>
      </div>
    </div>
  )
}
