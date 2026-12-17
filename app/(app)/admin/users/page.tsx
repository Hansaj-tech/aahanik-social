import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { listMembers } from '@/lib/dal/admin-logs'
import { BackLink } from '@/components/back-link'
import { UsersDirectory } from '@/components/admin/users-directory'

export default async function AdminUsersPage() {
  const me = await requireUserPage()
  if (me.role === 'member') notFound()
  const actor = toActor(me)
  const members = await listMembers(actor)

  return (
    <div className="flex flex-col gap-4 pb-6">
      <BackLink fallback={`/u/${me.username}`} />
      <div className="px-4">
        <UsersDirectory members={members} />
      </div>
    </div>
  )
}
