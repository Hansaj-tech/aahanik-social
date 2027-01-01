import { notFound } from 'next/navigation'
import { BackLink } from '@/components/back-link'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getGun } from '@/lib/dal/guns'
import { GunCard } from '@/components/gun-card'
import { docId } from '@/app/actions/schemas'

export default async function GunPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUserPage()
  const { id } = await params
  if (!docId.safeParse(id).success) notFound()
  const actor = toActor(me)
  const gun = await getGun(actor, id)
  if (!gun) notFound()
  return (
    <>
      <BackLink fallback="/feed" />
      <div className="px-4 pb-4">
        <GunCard gun={gun} viewerUsername={me.username} />
      </div>
    </>
  )
}
