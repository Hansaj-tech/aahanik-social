import { SignOutButton } from '@/components/auth/sign-out-button'
import { BackLink } from '@/components/back-link'
import { requireUserPage, toActor } from '@/lib/dal/session'
import { ProfileForm } from '@/components/profile-form'
import { PushToggle } from '@/components/settings/push-toggle'
import { RemindersManager } from '@/components/settings/reminders-manager'
import { MonthlyReportButton } from '@/components/settings/monthly-report-button'
import { ExportDataButton } from '@/components/settings/export-data-button'
import { DeleteAccountButton } from '@/components/settings/delete-account-button'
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
        <section className="rounded-[24px] bg-white p-6 shadow-card">
          <h2 className="font-display text-heading">Your data</h2>
          <p className="mt-1 text-body text-muted-foreground">Everything your account holds, as a JSON file.</p>
          <div className="mt-4">
            <ExportDataButton />
          </div>
        </section>
        <section className="rounded-[24px] bg-white p-2 shadow-card">
          <h2 className="sr-only">Account</h2>
          <SignOutButton />
          <DeleteAccountButton />
        </section>
      </div>
    </>
  )
}
