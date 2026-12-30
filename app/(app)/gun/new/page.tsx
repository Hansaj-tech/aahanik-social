import { BackLink } from '@/components/back-link'
import { requireUserPage } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { getConfig } from '@/lib/dal/config'
import { ComposeGun } from '@/components/compose-gun'
import { USERNAME_RE } from '@/lib/constants'

export default async function NewGunPage({ searchParams }: { searchParams: Promise<{ to?: string }> }) {
  const me = await requireUserPage()
  const { to } = await searchParams
  const [pre, config] = await Promise.all([
    to && USERNAME_RE.test(to) && to !== me.username ? getPublicProfile(to) : Promise.resolve(null),
    getConfig(),
  ])

  return (
    <>
      <BackLink fallback="/feed" />
      <header className="px-4 pb-2 pt-1">
        <h1 className="text-display text-orange-900 dark:text-ink">Write a ગુણ</h1>
        <p className="mt-1 max-w-[52ch] text-muted-foreground">Share a good quality or a prasang you saw in a friend. It shows on their profile and in the feed.</p>
      </header>
      <ComposeGun preselected={pre} draftKey={`gun-draft-${me.uid}`} hashtags={config.gunHashtags ?? []} />
    </>
  )
}
