import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Compose } from '@/components/icons'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { getProfileCounts, getProfileGuns } from '@/lib/dal/guns'
import { TabLinks } from '@/components/segmented'
import { Button } from '@/components/base/buttons/button'
import { UserAvatar } from '@/components/user-avatar'
import { GunCard } from '@/components/gun-card'
import { MedalRow } from '@/components/medals/medal-row'
import { StatTiles } from '@/components/stat-tiles'
import { ThemeButton } from '@/components/profile/theme-button'
import { ShareStreakButton } from '@/components/profile/share-streak-button'
import { getMedalStats } from '@/lib/dal/medals'
import { USERNAME_RE } from '@/lib/constants'
import { politeFirstName, politeName } from '@/lib/format'

/** The two quiet white buttons side by side on your own profile. */
const profileButton =
  'relative flex h-10 flex-1 items-center justify-center rounded-full border border-hairline bg-background px-3 text-subhead font-medium text-ink transition-[background-color,transform] duration-150 ease-[var(--ease-out)] before:absolute before:-inset-y-0.5 before:inset-x-0 active:scale-[0.97] disabled:opacity-60'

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
  const isMe = profile.id === me.uid
  const [guns, counts, medalStats] = await Promise.all([
    getProfileGuns(toActor(me), profile.id, tab),
    isMe ? null : getProfileCounts(profile.id),
    isMe ? getMedalStats(me) : null,
  ])
  const first = politeFirstName(profile)

  return (
    <>
      <section className="relative px-4 pb-8 pt-6">
        {isMe && (
          <div className="absolute right-4 top-4">
            <ThemeButton />
          </div>
        )}
        <div className="flex flex-col items-center text-center">
          <UserAvatar name={profile.displayName} src={profile.avatarUrl} className="h-14 w-14" />
          <h1 className="mt-3 max-w-full break-words text-title font-display">{politeName(profile)}</h1>
          <p className="mt-0.5 max-w-full break-words text-caption text-muted-foreground">
            @{profile.username} · {profile.kshetra}
          </p>
        </div>

        <div className="mt-6">
          <StatTiles
            items={
              medalStats
                ? [
                    { value: medalStats.rajipo, label: 'Rajipo' },
                    { value: medalStats.longestStreak, label: 'Longest streak' },
                    { value: medalStats.gunsWritten, label: 'ગુણ written' },
                  ]
                : [
                    { value: profile.streak, label: 'Day streak' },
                    { value: counts?.received ?? 0, label: 'ગુણ received' },
                    { value: counts?.praise ?? 0, label: 'Praise' },
                  ]
            }
          />
        </div>

        {isMe ? (
          <div className="mt-6 flex gap-3">
            <Link href="/settings" className={profileButton}>
              Settings
            </Link>
            <ShareStreakButton className={profileButton} />
          </div>
        ) : (
          <Button className="mt-6 h-11 w-full gap-2 rounded-full" href={`/gun/new?to=${profile.username}`} iconLeading={<Compose data-icon="leading" />}>Write a ગુણ</Button>
        )}
      </section>

      {medalStats && (
        <div className="pb-8">
          <MedalRow stats={medalStats} flat />
        </div>
      )}

      <TabLinks
        label="Profile sections"
        items={[
          { href: `/u/${profile.username}`, label: `About ${isMe ? 'you' : first}`, active: tab === 'received' },
          { href: `/u/${profile.username}?tab=written`, label: isMe ? 'Written by you' : `By ${first}`, active: tab === 'written' },
        ]}
      />

      {guns.length === 0 ? (
        <div className="px-4 py-12">
          <p className="max-w-[46ch] text-muted-foreground">
            {tab === 'received'
              ? isMe
                ? 'When a friend writes about a good quality they’ve seen in you, it will show up here.'
                : `No one has written about ${first} yet. Be the first to share what you’ve noticed.`
              : isMe
                ? 'ગુણ you write about others will show up here.'
                : `${first} hasn’t written any ગુણ yet.`}
          </p>
          {tab === 'written' && isMe && (
            <Button className="mt-4 h-11 gap-2 rounded-full px-6" href="/gun/new" iconLeading={<Compose data-icon="leading" />}>Write a ગુણ</Button>
          )}
          {tab === 'received' && !isMe && (
            <Button color="secondary" className="mt-4 h-11 gap-2 rounded-full px-5" href={`/gun/new?to=${profile.username}`} iconLeading={<Compose data-icon="leading" />}>Write about {first}</Button>
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-4 px-4 py-6">
          {guns.map((g) => (
            <GunCard key={g.id} gun={g} viewerUsername={me.username} />
          ))}
        </div>
      )}
    </>
  )
}
