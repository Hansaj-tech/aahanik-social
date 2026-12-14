import { redirect } from 'next/navigation'
import { requireUserPage } from '@/lib/dal/session'

/** Old link: there is one profile now. */
export default async function MePage() {
  const me = await requireUserPage()
  redirect(`/u/${me.username}`)
}
