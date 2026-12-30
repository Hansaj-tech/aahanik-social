import { requireUserPage } from '@/lib/dal/session'
import { getConfig } from '@/lib/dal/config'
import { WelcomeIntro } from '@/components/welcome-intro'

export default async function WelcomePage() {
  await requireUserPage()
  const config = await getConfig()
  return <WelcomeIntro hasHashtags={!!config.gunHashtags?.length} />
}
