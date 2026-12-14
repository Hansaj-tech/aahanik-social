import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Flame, Lock, PenLine } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { getProfileCounts, getProfileGuns } from '@/lib/dal/guns'
import { Button } from '@/components/ui/button'
import { UserAvatar } from '@/components/user-avatar'
import { GunCard } from '@/components/gun-card'
import { BadgeStrip } from '@/components/badge-strip'
import { getConfig } from '@/lib/dal/config'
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
  const isMe = profile.id === me.id
  const [guns, counts, config] = await Promise.all([
    getProfileGuns(toActor(me), profile.id, tab),
    getProfileCounts(profile.id),
    isMe ? getConfig() : null,
  ])
  const first = profile.displayName.split(' ')[0]

  return (
    <>
      <div className="h-20 bg-ink" aria-hidden />
      <section className="px-4">
        <div className="-mt-11 flex items-end justify-between gap-3">
          <UserAvatar name={profile.displayName} src={profile.avatarUrl} className="h-[88px] w-[88px] text-2xl ring-4 ring-white" />
          {isMe ? (
            <Button asChild variant="outline" className="h-10 rounded-full border-stone px-4">
              <Link href="/settings">Edit profile</Link>
            </Button>
          ) : (
            <Button asChild className="h-10 gap-2 rounded-full px-4">
              <Link href={`/gun/new?to=${profile.username}`}>
                <PenLine className="h-4 w-4" />
                Write a Gun
              </Link>
            </Button>
          )}
        </div>

        <h1 className="mt-3 text-[32px] font-extrabold">{profile.displayName}</h1>
        <p className="text-[15px] text-muted-foreground">
          @{profile.username}, {profile.kshetra}
        </p>
        {profile.bio && <p className="mt-3 max-w-[60ch] whitespace-pre-wrap">{profile.bio}</p>}

        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-[15px]">
          <div className="flex items-center gap-1.5">
            <Flame className="h-4 w-4 fill-genda text-genda" />
            <dt className="sr-only">Streak</dt>
            <dd>
              <strong className="font-extrabold">{profile.streak}</strong> <span className="text-muted-foreground">day streak</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Guns received</dt>
            <dd>
              <strong className="font-extrabold">{counts.received}</strong>{' '}
              <span className="text-muted-foreground">{counts.received === 1 ? 'Gun received' : 'Guns received'}</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Praise</dt>
            <dd>
              <strong className="font-extrabold">{counts.praise}</strong> <span className="text-muted-foreground">praise</span>
            </dd>
          </div>
        </dl>

        {isMe && config && (
          <section aria-label="Only you can see this" className="mt-5 rounded-[24px] bg-white p-4 shadow-[0_1px_2px_rgba(31,25,21,0.05)]">
            <p className="flex items-center gap-1.5 text-[13px] text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              Only you can see this
            </p>
            <p className="mt-1 text-[15px]">
              <strong className="font-display text-[22px] font-extrabold tabular-nums">{me.rajipo.toLocaleString('en-IN')}</strong>{' '}
              <span className="text-muted-foreground">Rajipo in total</span>
            </p>
            <BadgeStrip rajipo={me.rajipo} stages={config.achievementStages ?? []} />
          </section>
        )}
      </section>

      <nav aria-label="Profile sections" className="mt-5 flex border-b border-stone px-4">
        {(['received', 'written'] as const).map((t) => (
          <Link
            key={t}
            href={t === 'received' ? `/u/${profile.username}` : `/u/${profile.username}?tab=written`}
            scroll={false}
            aria-current={tab === t ? 'page' : undefined}
            className={cn(
              'relative h-12 px-3 font-display text-[17px] font-semibold leading-[3rem]',
              tab === t ? 'text-foreground' : 'text-muted-foreground hover:text-foreground',
            )}
          >
            {t === 'received' ? `About ${isMe ? 'you' : first}` : `Written by ${isMe ? 'you' : first}`}
            {tab === t && <span className="absolute inset-x-3 bottom-0 h-[2px] rounded-t bg-ink" />}
          </Link>
        ))}
      </nav>

      {guns.length === 0 ? (
        <div className="px-4 py-12">
          <p className="max-w-[46ch] text-muted-foreground">
            {tab === 'received'
              ? isMe
                ? 'When a friend writes about a good quality they’ve seen in you, it will show up here.'
                : `No one has written about ${first} yet. Be the first to share what you’ve noticed.`
              : isMe
                ? 'Guns you write about others will show up here.'
                : `${first} hasn’t written any Guns yet.`}
          </p>
          {tab === 'received' && !isMe && (
            <Button asChild className="mt-4 h-11 gap-2 rounded-full px-5">
              <Link href={`/gun/new?to=${profile.username}`}>
                <PenLine className="h-4 w-4" />
                Write about {first}
              </Link>
            </Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-3 p-4">
          {guns.map((g) => (
            <GunCard key={g.id} gun={g} viewerUsername={me.username} />
          ))}
        </div>
      )}
    </>
  )
}
