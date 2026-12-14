import Link from 'next/link'
import { notFound } from 'next/navigation'
import { BookOpen } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { listPending } from '@/lib/dal/guns'
import { listAll } from '@/lib/dal/announcements'
import { listStaff } from '@/lib/dal/users'
import { isAppAdmin } from '@/lib/policy'
import { Button } from '@/components/ui/button'
import { ModerationQueue } from '@/components/admin/moderation-queue'
import { NotificationComposer } from '@/components/admin/notification-composer'
import { RoleManager } from '@/components/admin/role-manager'

export default async function AdminPage() {
  const me = await requireUserPage()
  if (me.role === 'member') notFound()
  const actor = toActor(me)
  const appAdmin = isAppAdmin(actor)
  const [pending, announcements, staff] = await Promise.all([
    listPending(actor),
    appAdmin ? listAll(actor) : Promise.resolve([]),
    appAdmin ? listStaff(actor) : Promise.resolve([]),
  ])

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-[32px] font-extrabold">Admin</h1>
        <p className="mt-1 text-muted-foreground">{appAdmin ? 'App administrator' : `Kshetra admin · ${me.adminKshetras.join(', ')}`}</p>
      </div>
      <ModerationQueue initial={pending} scope={appAdmin ? 'all Kshetras' : me.adminKshetras.join(', ')} />
      {appAdmin && (
        <>
          <NotificationComposer announcements={announcements} />
          <RoleManager staff={staff} />
          <Button asChild variant="outline" className="gap-2 self-start">
            <Link href="/chaturmas/admin">
              <BookOpen className="h-4 w-4" />
              Chaturmas content
            </Link>
          </Button>
        </>
      )}
    </div>
  )
}
