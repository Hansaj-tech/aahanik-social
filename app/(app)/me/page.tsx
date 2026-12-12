import { SignOutButton } from '@clerk/nextjs'
import { LogOut } from 'lucide-react'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { getMyStats } from '@/lib/dal/users'
import { Card, CardContent } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { ProfileForm } from '@/components/profile-form'

export default async function MePage() {
  const me = await requireUserPage()
  const stats = await getMyStats(toActor(me))
  return (
    <div className="flex flex-col gap-6">
      <Card>
        <CardContent className="grid grid-cols-2 gap-4 py-5 text-center">
          <div>
            <p className="text-sm text-muted-foreground">Rajipo balance</p>
            <p className="text-3xl font-bold">{stats.rajipo}</p>
            <p className="text-xs text-muted-foreground">Only you can see this</p>
          </div>
          <div>
            <p className="text-sm text-muted-foreground">Streak</p>
            <p className="text-3xl font-bold">🔥 {stats.streak}</p>
            <p className="text-xs text-muted-foreground">Shown on your profile</p>
          </div>
        </CardContent>
      </Card>
      <ProfileForm initial={{ username: me.username, displayName: me.displayName, bio: me.bio, kshetra: me.kshetra }} />
      <SignOutButton redirectUrl="/sign-in">
        <Button variant="outline" className="gap-2 text-destructive">
          <LogOut className="h-4 w-4" />
          Sign out
        </Button>
      </SignOutButton>
    </div>
  )
}
