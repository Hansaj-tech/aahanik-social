import { notFound } from 'next/navigation'
import { requireUserPage } from '@/lib/dal/session'
import { getSeasonConfig, getTexts } from '@/lib/dal/chaturmas'
import { ChaturmasApp } from '@/components/chaturmas/chaturmas-app'
import { CHATURMAS_ENABLED } from '@/lib/chaturmas'

export default async function ChaturmasPage() {
  if (!CHATURMAS_ENABLED) notFound()
  await requireUserPage()
  const [config, texts] = await Promise.all([getSeasonConfig(), getTexts()])
  return (
    <div className="px-4 py-6">
      <ChaturmasApp config={config} texts={texts} />
    </div>
  )
}
