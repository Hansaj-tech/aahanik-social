import { notFound } from 'next/navigation'
import { StreakIcon, SparkleIcon, FullDayIcon, Lock, Pencil, PenLine, ShieldCheck, UsersIcon } from '@/components/icons'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getPublicProfile } from '@/lib/dal/users'
import { getProfileCounts, getProfileGuns } from '@/lib/dal/guns'
import { SegmentedLinks } from '@/components/segmented'
import { Button } from '@/components/base/buttons/button'
import { UserAvatar } from '@/components/user-avatar'
import { GunCard } from '@/components/gun-card'
import { BadgeStrip } from '@/components/badge-strip'
import { StatTiles } from '@/components/stat-tiles'
import { MonthlyReportQuickButton } from '@/components/profile/monthly-report-quick-button'
import { seesMembers } from '@/lib/policy'
import { ShareStreakButton } from '@/components/profile/share-streak-button'
import { getConfig } from '@/lib/dal/config'
import { USERNAME_RE } from '@/lib/constants'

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
  const [guns, counts, config] = await Promise.all([
    getProfileGuns(toActor(me), profile.id, tab),
    getProfileCounts(profile.id),
    isMe ? getConfig() : null,
  ])
  const first = profile.displayName.split(' ')[0]

  return (
    <>
      <div className="h-24 [background:var(--gradient-band)]" aria-hidden />
      <section className="px-4">
        <div className="-mt-11 flex items-end justify-between gap-3">
          <UserAvatar name={profile.displayName} src={profile.avatarUrl} className="h-[88px] w-[88px] text-heading ring-4 ring-white" />
          {!isMe && (
            <Button className="h-11 translate-y-2 gap-2 rounded-full px-4" href={`/gun/new?to=${profile.username}`} iconLeading={<PenLine data-icon="leading" />}>Write a ગુણ</Button>
          )}
        </div>

        <h1 className="mt-3 text-display font-display">{profile.displayName}</h1>
        <p className="text-body text-muted-foreground">
          @{profile.username}, {profile.kshetra}
        </p>
        {profile.bio && <p className="mt-3 max-w-[60ch] whitespace-pre-wrap">{profile.bio}</p>}

        {isMe && (
          // Its own row, full page width (not squeezed beside the avatar): room to keep
          // every button's text label and, on a narrow phone, wrap onto a second line that
          // sits entirely on this plain background instead of splitting across the band above.
          <div className="mt-3 flex flex-wrap items-center gap-2">
            {me.role !== 'member' && (
              <>
                <Button color="tertiary" className="px-3" href="/admin" iconLeading={<ShieldCheck data-icon="leading" />}>Admin</Button>
                {seesMembers(me.role) && <Button color="tertiary" className="px-3" href="/admin/users" iconLeading={<UsersIcon data-icon="leading" />}>Users</Button>}
              </>
            )}
            <MonthlyReportQuickButton />
            <Button color="tertiary" className="px-3" href="/settings" iconLeading={<Pencil data-icon="leading" />}>Edit</Button>
          </div>
        )}

        <dl className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-body">
          <div className="flex items-center gap-2">
            <StreakIcon className="h-4 w-4 text-genda" />
            <dt className="sr-only">Streak</dt>
            <dd>
              <strong className="font-display">{profile.streak}</strong> <span className="text-muted-foreground">day streak</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">ગુણ received</dt>
            <dd>
              <strong className="font-display">{counts.received}</strong>{' '}
              <span className="text-muted-foreground">ગુણ received</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Praise</dt>
            <dd>
              <strong className="font-display">{counts.praise}</strong> <span className="text-muted-foreground">praise</span>
            </dd>
          </div>
        </dl>

        {isMe && config && (
          <section aria-label="Only you can see this" className="mt-6 rounded-[24px] bg-background p-6 shadow-card">
            <p className="flex items-center gap-2 text-caption text-muted-foreground">
              <Lock className="h-3.5 w-3.5" />
              Only you can see this
            </p>
            <div className="mt-3">
              <StatTiles
                items={[
                  { icon: SparkleIcon, value: me.rajipo.toLocaleString('en-IN'), label: 'Rajipo', tone: 'brand' },
                  { icon: StreakIcon, value: `${profile.streak}d`, label: 'Day streak', tone: 'genda' },
                  { icon: FullDayIcon, value: String(me.perfectDaysCount), label: `Super day${me.perfectDaysCount === 1 ? '' : 's'}`, tone: 'teal' },
                ]}
              />
            </div>
            <BadgeStrip rajipo={me.rajipo} stages={config.achievementStages ?? []} />
            <ShareStreakButton />
          </section>
        )}
      </section>

      <SegmentedLinks
        label="Profile sections"
        className="mx-4 mt-6"
        items={[
          { href: `/u/${profile.username}`, label: `About ${isMe ? 'you' : first}`, active: tab === 'received' },
          { href: `/u/${profile.username}?tab=written`, label: `Written by ${isMe ? 'you' : first}`, active: tab === 'written' },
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
            <Button className="mt-4 h-11 gap-2 rounded-full px-6" href="/gun/new" iconLeading={<PenLine data-icon="leading" />}>Write a ગુણ</Button>
          )}
          {tab === 'received' && !isMe && (
            <Button color="secondary" className="mt-4 h-11 gap-2 rounded-full px-5" href={`/gun/new?to=${profile.username}`} iconLeading={<PenLine data-icon="leading" />}>Write about {first}</Button>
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
