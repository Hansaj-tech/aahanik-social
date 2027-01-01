import { SignOutButton } from '@/components/auth/sign-out-button'
import { BackLink } from '@/components/back-link'
import { requireUserPage } from '@/lib/dal/session'
import { ProfileForm } from '@/components/profile-form'
import { PushToggle } from '@/components/settings/push-toggle'
import { MonthlyReportButton } from '@/components/settings/monthly-report-button'
import { ExportDataButton } from '@/components/settings/export-data-button'
import { DeleteAccountButton } from '@/components/settings/delete-account-button'

export default async function SettingsPage() {
  const me = await requireUserPage()
  return (
    <>
      <div className="flex flex-col gap-6 px-4 pb-6 pt-3">
        <div className="-mb-1 flex items-center">
          <BackLink fallback={`/u/${me.username}`} iconOnly />
          <h1 className="text-display font-display">Settings</h1>
        </div>
        <section className="rounded-[20px] bg-background p-6 shadow-card">
          <ProfileForm initial={{ username: me.username, displayName: me.displayName, kshetra: me.kshetra, birthDate: me.birthDate }} />
        </section>
        <PushToggle />
        <section id="monthly-report" className="rounded-[20px] bg-background p-6 shadow-card scroll-mt-6">
          <h2 className="font-display text-heading">Monthly report</h2>
          <p className="mt-1 text-body text-muted-foreground">Your Rajipo, streaks, and bonus tasks as a PDF.</p>
          <div className="mt-4">
            <MonthlyReportButton />
          </div>
        </section>
        <section className="rounded-[20px] bg-background p-6 shadow-card">
          <h2 className="font-display text-heading">Your data</h2>
          <p className="mt-1 text-body text-muted-foreground">Everything your account holds, as a JSON file.</p>
          <div className="mt-4">
            <ExportDataButton />
          </div>
        </section>
        <section className="rounded-[20px] bg-background p-2 shadow-card">
          <h2 className="sr-only">Account</h2>
          <SignOutButton />
          <DeleteAccountButton />
        </section>
      </div>
    </>
  )
}
