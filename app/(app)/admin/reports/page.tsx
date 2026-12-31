import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getReportRows } from '@/lib/dal/admin-logs'
import { seesMembers } from '@/lib/policy'
import { Reports } from '@/components/admin/reports'

export default async function ReportsPage() {
  const me = await requireUserPage()
  if (!seesMembers(me.role)) notFound()
  const { rows, date } = await getReportRows(toActor(me))

  return <Reports rows={rows} date={date} />
}
