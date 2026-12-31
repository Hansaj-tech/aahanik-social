import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { listPending } from '@/lib/dal/guns'
import { listAll } from '@/lib/dal/announcements'
import { listStaff } from '@/lib/dal/users'
import { isAppAdmin, ROLE_LABEL, seesMembers } from '@/lib/policy'
import { Button } from '@/components/base/buttons/button'
import { AdminTabs } from '@/components/admin/admin-tabs'
import { StatTile } from '@/components/admin/stat-tile'
import { ChevronRight, ShieldCheck, NoticeIcon, Heart, AuditIcon } from '@/components/icons'
import { getFreshConfig, readActivities } from '@/lib/dal/config'
import { listAuditLog } from '@/lib/dal/audit'
import type { AppConfigData } from '@/db'

export default async function AdminPage() {
  const me = await requireUserPage()
  if (me.role === 'member') notFound()
  const actor = toActor(me)
  const appAdmin = isAppAdmin(actor)
  const [pending, announcements, staff, acts, config, audit] = await Promise.all([
    listPending(actor),
    listAll(actor),
    appAdmin ? listStaff(actor) : Promise.resolve([]),
    appAdmin ? readActivities() : Promise.resolve([]),
    appAdmin ? getFreshConfig() : Promise.resolve({} as AppConfigData),
    appAdmin ? listAuditLog(actor) : Promise.resolve([]),
  ])

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-display font-display">Admin</h1>
        <p className="mt-1 text-muted-foreground">{appAdmin ? ROLE_LABEL.admin : `${ROLE_LABEL[me.role]} · ${me.adminKshetras.join(', ')}`}</p>
      </div>
      {/* Always 2-across. This app is mobile-only in practice — flattening to one row at any
          breakpoint kept getting exercised on devices/emulators that report desktop-class
          widths while still rendering each tile too narrow for its label. Fixed 2-up removes
          the breakpoint guesswork entirely: every tile always gets about half the screen. */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon={Heart} value={pending.length} label="Pending" tone="var(--tone-pooja)" toneSoft="var(--tone-pooja-soft)" />
        <StatTile icon={NoticeIcon} value={announcements.length} label="Notices" tone="var(--tone-aarti)" toneSoft="var(--tone-aarti-soft)" />
        {appAdmin && <StatTile icon={ShieldCheck} value={staff.length} label="Staff" tone="var(--tone-vanchan)" toneSoft="var(--tone-vanchan-soft)" />}
        {appAdmin && <StatTile icon={AuditIcon} value={audit.length} label="Audit log" tone="var(--tone-mansi)" toneSoft="var(--tone-mansi-soft)" />}
      </div>
      {seesMembers(me.role) && (
        <div className="flex flex-wrap gap-2">
          <Button color="secondary" size="sm" href="/admin/reports" iconTrailing={<ChevronRight data-icon="trailing" />}>Reports</Button>
          <Button color="secondary" size="sm" href="/admin/users" iconTrailing={<ChevronRight data-icon="trailing" />}>Members</Button>
        </div>
      )}
      <AdminTabs
        pending={pending}
        scope={appAdmin ? 'all Kshetras' : me.adminKshetras.join(', ')}
        appAdmin={appAdmin}
        adminKshetras={me.adminKshetras}
        announcements={announcements}
        staff={staff}
        acts={acts}
        config={config}
        audit={audit}
      />
    </div>
  )
}
