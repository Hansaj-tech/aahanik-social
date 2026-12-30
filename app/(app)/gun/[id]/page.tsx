import { notFound } from 'next/navigation'
import { BackLink } from '@/components/back-link'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getComments, getGun } from '@/lib/dal/guns'
import { canModerate } from '@/lib/policy'
import { GunCard } from '@/components/gun-card'
import { GunComments } from '@/components/gun-comments'
import { docId } from '@/app/actions/schemas'

export default async function GunPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUserPage()
  const { id } = await params
  if (!docId.safeParse(id).success) notFound()
  const actor = toActor(me)
  const gun = await getGun(actor, id)
  if (!gun) notFound()
  const comments = gun.status === 'approved' ? await getComments(actor, id) : []
  return (
    <>
      <BackLink fallback="/feed" />
      <div className="px-4 pb-4">
        <GunCard gun={gun} viewerUsername={me.username} isDetailPage />
        {gun.status === 'approved' && <GunComments gunId={gun.id} initial={comments} canComment canDelete={canModerate(actor, gun.kshetra)} />}
      </div>
    </>
  )
}
