import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getMemberBreakdown } from '@/lib/dal/admin-logs'
import { seesMembers } from '@/lib/policy'
import { BackLink } from '@/components/back-link'
import { MemberDetail } from '@/components/admin/member-detail'
import { USERNAME_RE } from '@/lib/constants'

export default async function AdminUserDetailPage({ params }: { params: Promise<{ username: string }> }) {
  const me = await requireUserPage()
  if (!seesMembers(me.role)) notFound()
  const { username } = await params
  if (!USERNAME_RE.test(username)) notFound()

  const actor = toActor(me)
  const result = await getMemberBreakdown(actor, username, 'month').catch(() => null)
  if (!result) notFound()

  return (
    <div className="flex flex-col gap-4 pb-6">
      <BackLink fallback="/admin/users" />
      <div className="px-4">
        <MemberDetail member={result.member} viewerUsername={me.username} viewerIsAppAdmin={me.role === 'admin'} viewerAdminKshetras={me.adminKshetras} />
      </div>
    </div>
  )
}
