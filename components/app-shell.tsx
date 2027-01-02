'use client'

import { useEffect } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AahanikTab, FeedTab, LeaderboardTab, ShieldCheck } from '@/components/icons'
import { trackPath } from '@/lib/nav-stack'
import { cn } from '@/lib/utils'
import { InstallPrompt } from '@/components/install-prompt'
import { AppHeader } from '@/components/app-header'

interface ShellProps {
  /** null while the signed-in person is still loading. */
  username: string | null
  /** The rest of the header's data — also null while loading. Kept as one bundle
   * rather than separate optional props, since they only ever arrive together. */
  me: { displayName: string; avatarUrl: string | null; isAdmin: boolean; needsAttention: boolean } | null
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
  ]

  return (
    <div className="min-h-dvh bg-orange-50/70 pb-[calc(88px+env(safe-area-inset-bottom))] dark:bg-surface">
      {showHeader && me && (
        <AppHeader
          username={username!}
          displayName={me.displayName}
          avatarUrl={me.avatarUrl}
          needsAttention={me.needsAttention}
        />
      )}
      {/* max-w-lg (512px) — matches the sibling app's own container width (its main is
          max-w-lg mx-auto). */}
      <main className={cn('mx-auto max-w-lg', !showHeader && 'pt-[env(safe-area-inset-top)]')}>
        <InstallPrompt />
        {children}
      </main>

      {/* Tab bar: docked to the bottom edge, solid (no blur or shadow), with a label under every
          icon. Left out while writing a ગુણ, where the send bar has the bottom edge. */}
      {pathname !== '/gun/new' && (
        <nav
          aria-label="Main"
          className="fixed inset-x-0 bottom-0 z-40 border-t border-hairline bg-background pb-[env(safe-area-inset-bottom)]"
        >
          {/* Equal columns. min-w-max keeps "Leaderboard" from being squeezed on a small phone. */}
          <div className="mx-auto flex h-16 max-w-lg">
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
                  'flex min-w-max flex-1 flex-col items-center justify-center gap-1 text-caption font-medium transition-[color,opacity] duration-150 ease-[var(--ease-out)] active:opacity-60',
                  t.active ? 'text-tint' : 'text-muted-foreground hover:text-ink',
                )}
              >
                <t.icon aria-hidden weight={t.active ? 'fill' : 'regular'} className="h-6 w-6" />
                {t.label}
              </Link>
            ))}
          </div>
        </nav>
      )}
    </div>
  )
}
