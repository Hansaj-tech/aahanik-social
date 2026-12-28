import { notFound } from 'next/navigation'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getTexts } from '@/lib/dal/chaturmas'
import { ContentEditor } from '@/components/chaturmas/admin/content-editor'
import { SeedButton } from '@/components/chaturmas/admin/seed-button'
import { CHATURMAS_ENABLED } from '@/lib/chaturmas'
import { isAppAdmin } from '@/lib/policy'

export default async function ChaturmasAdminPage() {
  if (!CHATURMAS_ENABLED) notFound()
  const me = await requireUserPage()
  if (!isAppAdmin(toActor(me))) notFound()
  const texts = await getTexts()
  return (
    <div className="flex flex-col gap-6 px-4 py-6">
      <div>
        <h1 className="text-display font-display">Chaturmas Content Admin</h1>
        <p className="mt-1 text-muted-foreground">Load sample data or edit daily readings.</p>
      </div>
      <SeedButton />
      <ContentEditor texts={texts} />
    </div>
  )
}
