import Link from 'next/link'
import { notFound } from 'next/navigation'
import { ChevronLeft } from 'lucide-react'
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
  return (
    <>
      <Link href="/feed" className="flex h-12 items-center gap-1 border-b border-hairline px-3 text-[15px] text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-5 w-5" />
        Feed
      </Link>
      <div className="p-4">
        <GunCard gun={gun} viewerUsername={me.username} />
      </div>
    </>
  )
}
