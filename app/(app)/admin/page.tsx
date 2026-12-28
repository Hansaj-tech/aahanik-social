import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { listPending } from '@/lib/dal/guns'
import { listAll } from '@/lib/dal/announcements'
import { listStaff } from '@/lib/dal/users'
import { isAppAdmin, isSuperAdmin } from '@/lib/policy'
import { AdminTabs } from '@/components/admin/admin-tabs'
import { StatTile } from '@/components/admin/stat-tile'
import { ShieldCheck, NoticeIcon, Heart, AuditIcon } from '@/components/icons'
import { listActivities } from '@/lib/dal/tracker'
import { getConfig } from '@/lib/dal/config'
import { listAuditLog } from '@/lib/dal/audit'
import { getWeeklyDigest } from '@/lib/dal/leaderboard'
import { getKshetraReport } from '@/lib/dal/admin-logs'
import type { AppConfigData } from '@/db'

export default async function AdminPage() {
  const me = await requireUserPage()
  if (me.role === 'member') notFound()
  const actor = toActor(me)
  const appAdmin = isAppAdmin(actor)
  const superAdmin = isSuperAdmin(actor)
  const [pending, announcements, staff, acts, config, audit, digest, report] = await Promise.all([
    listPending(actor),
    appAdmin ? listAll(actor) : Promise.resolve([]),
    appAdmin ? listStaff(actor) : Promise.resolve([]),
    appAdmin ? listActivities('', { includeInactive: true }) : Promise.resolve([]),
    appAdmin ? getConfig() : Promise.resolve({} as AppConfigData),
    appAdmin ? listAuditLog(actor) : Promise.resolve([]),
    getWeeklyDigest(actor),
    getKshetraReport(actor),
  ])

  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-display font-display">Admin</h1>
        <p className="mt-1 text-muted-foreground">{appAdmin ? 'App administrator' : `Kshetra admin · ${me.adminKshetras.join(', ')}`}</p>
      </div>
      {/* Always 2-across. This app is mobile-only in practice — flattening to one row at any
          breakpoint kept getting exercised on devices/emulators that report desktop-class
          widths while still rendering each tile too narrow for its label. Fixed 2-up removes
          the breakpoint guesswork entirely: every tile always gets about half the screen. */}
      <div className="grid grid-cols-2 gap-3">
        <StatTile icon={Heart} value={pending.length} label="Pending" tone="var(--tone-pooja)" toneSoft="var(--tone-pooja-soft)" />
        {appAdmin && <StatTile icon={ShieldCheck} value={staff.length} label="Staff" tone="var(--tone-vanchan)" toneSoft="var(--tone-vanchan-soft)" />}
        {appAdmin && <StatTile icon={NoticeIcon} value={announcements.length} label="Notices" tone="var(--tone-aarti)" toneSoft="var(--tone-aarti-soft)" />}
        {appAdmin && <StatTile icon={AuditIcon} value={audit.length} label="Audit log" tone="var(--tone-mansi)" toneSoft="var(--tone-mansi-soft)" />}
      </div>
      <AdminTabs
        pending={pending}
        scope={appAdmin ? 'all Kshetras' : me.adminKshetras.join(', ')}
        appAdmin={appAdmin}
        superAdmin={superAdmin}
        announcements={announcements}
        staff={staff}
        acts={acts}
        config={config}
        audit={audit}
        digest={digest}
        report={report}
      />
    </div>
  )
}
