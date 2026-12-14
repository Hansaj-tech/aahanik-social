import { SignOutButton } from '@clerk/nextjs'
import { Flame, LogOut } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getMyStats } from '@/lib/dal/users'
import { Button } from '@/components/ui/button'
import { ProfileForm } from '@/components/profile-form'
import { BadgeStrip } from '@/components/badge-strip'
import { getConfig } from '@/lib/dal/config'

export default async function MePage() {
  const me = await requireUserPage()
  const [stats, config] = await Promise.all([getMyStats(toActor(me)), getConfig()])
  return (
    <div className="flex flex-col gap-8 px-4 py-6">
      <div>
        <h1 className="text-[32px] font-extrabold">Your profile</h1>
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-1 text-[15px]">
          <div className="flex items-center gap-1.5">
            <Flame className="h-4 w-4 fill-genda text-genda" />
            <dt className="sr-only">Streak</dt>
            <dd>
              <strong className="font-extrabold">{stats.streak}</strong> <span className="text-muted-foreground">day streak, shown on your profile</span>
            </dd>
          </div>
          <div>
            <dt className="sr-only">Rajipo</dt>
            <dd>
              <strong className="font-extrabold">{stats.rajipo.toLocaleString('en-IN')}</strong>{' '}
              <span className="text-muted-foreground">Rajipo, only you can see this</span>
            </dd>
          </div>
        </dl>
      </div>
      <div className="-mt-4">
        <BadgeStrip rajipo={stats.rajipo} stages={config.achievementStages ?? []} />
      </div>
      <ProfileForm initial={{ username: me.username, displayName: me.displayName, bio: me.bio, kshetra: me.kshetra }} />
      <SignOutButton redirectUrl="/sign-in">
        <Button variant="outline" className="h-11 gap-2 self-start rounded-full border-stone text-kumkum">
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </SignOutButton>
    </div>
  )
}
