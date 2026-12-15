import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { listPending } from '@/lib/dal/guns'
import { listAll } from '@/lib/dal/announcements'
import { listStaff } from '@/lib/dal/users'
import { isAppAdmin } from '@/lib/policy'
import { AdminTabs } from '@/components/admin/admin-tabs'
import { listActivities } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { listAuditLog } from '@/lib/dal/audit'
import type { AppConfigData } from '@/db'

export default async function AdminPage() {
  const me = await requireUserPage()
  if (me.role === 'member') notFound()
  const actor = toActor(me)
  const appAdmin = isAppAdmin(actor)
  const [pending, announcements, staff, acts, config, audit] = await Promise.all([
    listPending(actor),
    appAdmin ? listAll(actor) : Promise.resolve([]),
    appAdmin ? listStaff(actor) : Promise.resolve([]),
    appAdmin ? listActivities('', { includeInactive: true }) : Promise.resolve([]),
    appAdmin ? getConfig() : Promise.resolve({} as AppConfigData),
    appAdmin ? listAuditLog(actor) : Promise.resolve([]),
  ])

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-display font-display">Admin</h1>
        <p className="mt-1 text-muted-foreground">{appAdmin ? 'App administrator' : `Kshetra admin · ${me.adminKshetras.join(', ')}`}</p>
      </div>
      <AdminTabs
        pending={pending}
        scope={appAdmin ? 'all Kshetras' : me.adminKshetras.join(', ')}
        appAdmin={appAdmin}
        announcements={announcements}
        staff={staff}
        acts={acts}
        config={config}
        audit={audit}
      />
    </div>
  )
}
