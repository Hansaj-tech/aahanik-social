import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getGun } from '@/lib/dal/guns'
import { GunCard } from '@/components/gun-card'
import { uuid } from '@/app/actions/schemas'

export default async function GunPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireUserPage()
  const { id } = await params
  if (!uuid.safeParse(id).success) notFound()
  const gun = await getGun(toActor(me), id)
  if (!gun) notFound()
  return <GunCard gun={gun} viewerUsername={me.username} />
}
