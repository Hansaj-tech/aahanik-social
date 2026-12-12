import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Flame, PenLine } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { getProfileGuns } from '@/lib/dal/guns'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { UserAvatar } from '@/components/user-avatar'
import { GunCard } from '@/components/gun-card'
import { USERNAME_RE } from '@/lib/constants'
import { cn } from '@/lib/utils'

export default async function ProfilePage({
  params,
  searchParams,
}: {
  params: Promise<{ username: string }>
  searchParams: Promise<{ tab?: string }>
}) {
  const me = await requireUserPage()
  const { username } = await params
  const { tab: rawTab } = await searchParams
  if (!USERNAME_RE.test(username)) notFound()
  const profile = await getPublicProfile(username)
  if (!profile) notFound()

  const tab = rawTab === 'written' ? 'written' : 'received'
  const guns = await getProfileGuns(toActor(me), profile.id, tab)
  const isMe = profile.id === me.id

  return (
    <>
      <div className="mb-6 flex items-start gap-4">
        <UserAvatar name={profile.displayName} src={profile.avatarUrl} className="h-20 w-20 text-xl" />
        <div className="min-w-0 flex-1">
          <h1 className="truncate text-2xl font-bold text-foreground">{profile.displayName}</h1>
          <p className="text-sm text-muted-foreground">@{profile.username}</p>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="secondary">{profile.kshetra}</Badge>
            <span className="inline-flex items-center gap-1 rounded-full bg-orange-500/10 px-2.5 py-0.5 text-sm font-semibold text-orange-600">
              <Flame className="h-4 w-4" />
              {profile.streak} day streak
            </span>
          </div>
          {profile.bio && <p className="mt-3 whitespace-pre-wrap text-sm text-foreground">{profile.bio}</p>}
        </div>
      </div>

      <div className="mb-6">
        {isMe ? (
          <Button asChild variant="outline" className="w-full">
            <Link href="/me">Edit profile</Link>
          </Button>
        ) : (
          <Button asChild className="w-full gap-2">
            <Link href={`/gun/new?to=${profile.username}`}>
              <PenLine className="h-4 w-4" />
              Share a Gun about {profile.displayName.split(' ')[0]}
            </Link>
          </Button>
        )}
      </div>

      <div className="mb-4 grid grid-cols-2 rounded-full bg-muted p-1">
        {(['received', 'written'] as const).map((t) => (
          <Link
            key={t}
            href={t === 'received' ? `/u/${profile.username}` : `/u/${profile.username}?tab=written`}
            scroll={false}
            className={cn(
              'rounded-full py-1.5 text-center text-sm font-medium',
              tab === t ? 'bg-card text-foreground shadow-sm' : 'text-muted-foreground',
            )}
          >
            {t === 'received' ? 'Gun received' : 'Gun shared'}
          </Link>
        ))}
      </div>

      <div className="flex flex-col gap-4">
        {guns.length === 0 ? (
          <p className="rounded-xl border border-dashed border-border p-8 text-center text-sm text-muted-foreground">
            {tab === 'received' ? 'No Guns yet.' : 'Has not shared any Guns yet.'}
          </p>
        ) : (
          guns.map((g) => <GunCard key={g.id} gun={g} viewerUsername={me.username} />)
        )}
      </div>
    </>
  )
}
