import { requireUserPage } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { ComposeGun } from '@/components/compose-gun'
import { USERNAME_RE } from '@/lib/constants'

export default async function NewGunPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const me = await requireUserPage()
  const { to } = await searchParams
  const pre = to && USERNAME_RE.test(to) && to !== me.username ? await getPublicProfile(to) : null

  return (
    <>
      <h1 className="text-2xl font-bold text-foreground">Share a Gun</h1>
      <p className="mb-5 mt-1 text-muted-foreground">Write about a good quality or a positive prasang you noticed in a friend.</p>
      <ComposeGun preselected={pre} />
    </>
  )
}
