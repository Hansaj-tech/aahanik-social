import { requireUserPage } from '@/lib/dal/session'
import { AppShell } from '@/components/app-shell'
import { TimezoneSync } from '@/components/timezone-sync'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUserPage()
  return (
    <AppShell username={me.username} displayName={me.displayName} avatarUrl={me.avatarUrl} isStaff={me.role !== 'member'}>
      <TimezoneSync saved={me.timezone} />
      {children}
    </AppShell>
  )
}
