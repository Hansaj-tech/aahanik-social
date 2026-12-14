import Link from 'next/link'
import { ChevronLeft } from 'lucide-react'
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
      <Link href="/feed" className="flex h-12 items-center gap-1 border-b border-hairline px-3 text-body text-muted-foreground transition-colors hover:text-foreground">
        <ChevronLeft className="h-5 w-5" />
        Feed
      </Link>
      <header className="px-4 pb-2 pt-5">
        <h1 className="text-title">Write a ગુણ</h1>
        <p className="mt-1 max-w-[52ch] text-muted-foreground">Share a good quality or a prasang you saw in a friend. It shows on their profile and in the feed.</p>
      </header>
      <ComposeGun preselected={pre} />
    </>
  )
}
