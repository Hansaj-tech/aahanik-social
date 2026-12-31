'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, ProfileTab, ShieldCheck } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'
import { AppHeader } from '@/components/app-header'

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
  const showHeader = username !== null && me !== null

  const tabs = [
    { href: '/', label: 'Aahanik', icon: AahanikTab, active: pathname === '/' },
    { href: '/leaderboard', label: 'Leaderboard', icon: LeaderboardTab, active: pathname.startsWith('/leaderboard') },
    { href: '/feed', label: 'Feed', icon: FeedTab, active: pathname.startsWith('/feed') || pathname.startsWith('/gun/') },
    // Moderators and admins track their Aahanik like everyone else; this is one tab more, not instead.
    ...(me?.isAdmin ? [{ href: '/admin', label: 'Admin', icon: ShieldCheck, active: pathname.startsWith('/admin') }] : []),
    { href: username ? `/u/${username}` : '/me', label: 'Profile', icon: ProfileTab, active: pathname === `/u/${username}` || pathname === '/settings' },
  ]

  return (
    // The sibling app's page background is a warm tinted orange-50/70, not a plain
    // cream/white — visible in every gap between cards.
    <div className="min-h-dvh bg-orange-50/70 pb-[calc(88px+env(safe-area-inset-bottom))] dark:bg-surface">
      {showHeader && me && (
        <AppHeader
          username={username!}
          displayName={me.displayName}
          avatarUrl={me.avatarUrl}
          kshetra={me.kshetra}
          needsAttention={me.needsAttention}
        />
      )}
      {/* max-w-lg (512px) — matches the sibling app's own container width (its main is
          max-w-lg mx-auto). */}
      <main className={cn('mx-auto max-w-lg', !showHeader && 'pt-[env(safe-area-inset-top)]')}>
        <InstallPrompt />
        {children}
      </main>

      {/* Tab bar: a single minimal floating pill, icons only, no label text, no
          separate button beside it — always on screen, no hide-on-scroll. Left out while writing a ગુણ,
          where the send bar has the bottom edge. */}
      {pathname !== '/gun/new' && (
        <div className="fixed inset-x-0 bottom-4 z-40 flex justify-center px-4" style={{ paddingBottom: 'env(safe-area-inset-bottom)' }}>
          <nav aria-label="Main" className="flex items-center gap-1 rounded-full bg-background p-1.5 shadow-[0_8px_24px_rgba(0,0,0,0.12)]">
            {tabs.map((t) => (
              <Link
                key={t.href}
                href={t.href}
                // `prefetch={true}` (the old value here) fetches each OTHER tab's full
                // page data in the background the moment this bar is on screen — since
                // it's fixed/always visible, that's 3 extra full session-checks (incl.
                // the checkRevoked round trip in lib/dal/session.ts) and Firestore reads
                // competing with whatever the user is actually doing, repeated every
                // time the 3-minute staleTimes.dynamic window (next.config.mjs) lapses
                // while the app sits open. Falling back to the default ("auto") only
                // prefetches down to each tab's own loading.tsx boundary — instant
                // tap feedback via its skeleton, without the background data fetch.
                prefetch={username !== null ? undefined : false}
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
      )}
    </div>
  )
}
