import { SignOutButton } from '@clerk/nextjs'
import { LogOut } from '@/components/icons'
import { BackLink } from '@/components/back-link'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { ProfileForm } from '@/components/profile-form'
import { PushToggle } from '@/components/settings/push-toggle'
import { RemindersManager } from '@/components/settings/reminders-manager'
import { MonthlyReportButton } from '@/components/settings/monthly-report-button'
import { activeDate, listActivities } from '@/lib/dal/tracker'
import { listReminders } from '@/lib/dal/push'

export default async function SettingsPage() {
  const me = await requireUserPage()
  const actor = toActor(me)
  const date = await activeDate(actor)
  const [tasks, prefs] = await Promise.all([listActivities(date), listReminders(actor)])
  return (
    <>
      <BackLink fallback={`/u/${me.username}`} />
      <div className="flex flex-col gap-6 px-4 pb-6 pt-1">
        <h1 className="text-display font-display">Edit profile</h1>
        <section className="rounded-[24px] bg-white p-6 shadow-card">
          <ProfileForm initial={{ username: me.username, displayName: me.displayName, bio: me.bio, kshetra: me.kshetra }} />
        </section>
        <section className="rounded-[24px] bg-white p-6 shadow-card">
          <PushToggle />
        </section>
        <section className="rounded-[24px] bg-white p-6 shadow-card">
          <h2 className="font-display text-heading">Monthly report</h2>
          <p className="mt-1 text-body text-muted-foreground">Your Rajipo, streaks, and bonus tasks as a PDF.</p>
          <div className="mt-4">
            <MonthlyReportButton />
          </div>
        </section>
        <RemindersManager tasks={tasks.map((t) => ({ id: t.id, name: t.name }))} prefs={prefs} />
        <section className="rounded-[24px] bg-white p-2 shadow-card">
          <h2 className="sr-only">Account</h2>
          <SignOutButton redirectUrl="/sign-in">
            <button className="flex h-12 w-full items-center gap-3 rounded-2xl px-3 text-left text-body font-medium text-ink transition-[background-color,transform] duration-150 ease-[var(--ease-out)] active:scale-[0.98] active:bg-surface">
              <LogOut className="h-[18px] w-[18px]" />
              Sign out
            </button>
          </SignOutButton>
        </section>
      </div>
    </>
  )
}
