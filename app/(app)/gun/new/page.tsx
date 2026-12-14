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
      <header className="px-4 pb-2 pt-6">
        <h1 className="text-[32px] font-extrabold">Write a Gun</h1>
        <p className="mt-1 max-w-[52ch] text-muted-foreground">Share a good quality or a prasang you saw in a friend. It shows on their profile and in the feed.</p>
      </header>
      <ComposeGun preselected={pre} />
    </>
  )
}
