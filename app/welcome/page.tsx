import { requireUserPage } from '@/lib/dal/session'
import { WelcomeIntro } from '@/components/welcome-intro'

export default async function WelcomePage() {
  await requireUserPage()
  return <WelcomeIntro />
}
