import { requireUserPage } from '@/lib/dal/session'
import { getSeasonConfig, getTexts } from '@/lib/dal/chaturmas'
import { ChaturmasApp } from '@/components/chaturmas/chaturmas-app'

export default async function ChaturmasPage() {
  await requireUserPage()
  const [config, texts] = await Promise.all([getSeasonConfig(), getTexts()])
  return <ChaturmasApp config={config} texts={texts} />
}
