'use client'

import { Tabs } from '@/components/application/tabs/tabs'
import { ModerationQueue } from '@/components/admin/moderation-queue'
import { NotificationComposer } from '@/components/admin/notification-composer'
import { RoleManager } from '@/components/admin/role-manager'
import { ActivitiesEditor } from '@/components/admin/activities-editor'
import { ContentEditor } from '@/components/admin/content-editor'
import { AuditLog } from '@/components/admin/audit-log'
import { WeeklyDigest } from '@/components/admin/weekly-digest'
import { KshetraReport } from '@/components/admin/kshetra-report'
import type { GunView } from '@/lib/dal/guns'
import type { Announcement } from '@/lib/dal/announcements'
import type { Activity } from '@/lib/dal/tracker'
import type { AppConfigData } from '@/db'
import type { AuditRow } from '@/lib/dal/audit'
import type { DigestRow } from '@/lib/dal/leaderboard'
import type { KshetraReportRow } from '@/lib/dal/admin-logs'

type Role = 'member' | 'kshetra_admin' | 'admin'
interface Staff {
  username: string
  displayName: string
  avatarUrl: string | null
  role: Role
  adminKshetras: string[]
}

export function AdminTabs({
  pending,
  scope,
  appAdmin,
  adminKshetras,
  announcements,
  staff,
  acts,
  config,
  audit,
  digest,
  report,
}: {
  pending: GunView[]
  scope: string
  appAdmin: boolean
  /** The Kshetras a non-app-admin may post notifications to — ignored when appAdmin is true. */
  adminKshetras: string[]
  announcements: Announcement[]
  staff: Staff[]
  acts: Activity[]
  config: AppConfigData
  audit: AuditRow[]
  digest: { kshetra: string; top: DigestRow[] }[]
  report: KshetraReportRow[]
}) {
  if (!appAdmin) {
    return (
      <Tabs>
        <Tabs.List type="underline" items={[
          { id: 'approvals', label: 'Approvals', badge: pending.length || undefined },
          { id: 'digest', label: 'Digest' },
          { id: 'report', label: 'Report' },
          { id: 'announcements', label: 'Announcements' },
        ]} />
        <Tabs.Panel id="approvals" className="mt-6">
          <ModerationQueue initial={pending} scope={scope} />
        </Tabs.Panel>
        <Tabs.Panel id="digest" className="mt-6">
          <WeeklyDigest groups={digest} />
        </Tabs.Panel>
        <Tabs.Panel id="report" className="mt-6">
          <KshetraReport rows={report} />
        </Tabs.Panel>
        <Tabs.Panel id="announcements" className="mt-6">
          <NotificationComposer announcements={announcements} allowedKshetras={adminKshetras} />
        </Tabs.Panel>
      </Tabs>
    )
  }

  return (
    <Tabs>
      <Tabs.List type="underline" items={[
        { id: 'approvals', label: 'Approvals', badge: pending.length || undefined },
        { id: 'digest', label: 'Digest' },
        { id: 'report', label: 'Report' },
        { id: 'tasks', label: 'Tasks' },
        { id: 'content', label: 'Content' },
        { id: 'announcements', label: 'Announcements' },
        { id: 'roles', label: 'Roles' },
        { id: 'audit', label: 'Audit log' },
      ]} />
      <Tabs.Panel id="approvals" className="mt-6">
        <ModerationQueue initial={pending} scope={scope} />
      </Tabs.Panel>
      <Tabs.Panel id="digest" className="mt-6">
        <WeeklyDigest groups={digest} />
      </Tabs.Panel>
      <Tabs.Panel id="report" className="mt-6">
        <KshetraReport rows={report} />
      </Tabs.Panel>
      <Tabs.Panel id="tasks" className="mt-6 flex flex-col gap-6">
        <ActivitiesEditor activities={acts} categories={config.bonusCategories ?? []} />
      </Tabs.Panel>
      <Tabs.Panel id="content" className="mt-6">
        <ContentEditor config={config} />
      </Tabs.Panel>
      <Tabs.Panel id="announcements" className="mt-6">
        <NotificationComposer announcements={announcements} allowedKshetras={null} />
      </Tabs.Panel>
      <Tabs.Panel id="roles" className="mt-6">
        <RoleManager staff={staff} />
      </Tabs.Panel>
      <Tabs.Panel id="audit" className="mt-6 overflow-hidden rounded-[24px] bg-background shadow-card">
        <AuditLog rows={audit} />
      </Tabs.Panel>
    </Tabs>
  )
}
