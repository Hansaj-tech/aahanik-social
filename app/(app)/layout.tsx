import { requireUserPage } from '@/lib/dal/session'
import { AppShell } from '@/components/app-shell'

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const me = await requireUserPage()
  return (
    <AppShell username={me.username} isStaff={me.role !== 'member'}>
      {children}
    </AppShell>
  )
}
