import { Suspense } from 'react'
import { redirect } from 'next/navigation'
import { requireUserPage } from '@/lib/dal/session'
import { AppShell } from '@/components/app-shell'
import { TimezoneSync } from '@/components/timezone-sync'

/** The frame and tab bar are sent at once; the page follows when the database has answered. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <Suspense fallback={<AppShell username={null} me={null}>{null}</AppShell>}>
      <SignedIn>{children}</SignedIn>
    </Suspense>
  )
}

async function SignedIn({ children }: { children: React.ReactNode }) {
  const me = await requireUserPage()
  // Joined before birthDate was collected at onboarding — ask once, on its own page, same
  // as onboarding itself gates everything else until it's done.
  if (!me.birthDate) redirect('/fill-birthday')
  return (
    <AppShell
      username={me.username}
      me={{
        displayName: me.displayName,
        avatarUrl: me.avatarUrl,
        kshetra: me.kshetra,
        isAdmin: me.role !== 'member',
        needsAttention: !me.sawLogsNotice,
      }}
    >
      <TimezoneSync saved={me.timezone} />
      {children}
    </AppShell>
  )
}
