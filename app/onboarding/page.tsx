import { redirect } from 'next/navigation'
import { adminAuth } from '@/lib/firebase-admin'
import { getSession } from '@/lib/dal/session'
import { OnboardingForm } from '@/components/onboarding-form'

export default async function OnboardingPage() {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (user) redirect('/')
  const fbUser = await adminAuth().getUser(uid)

  return (
    <main className="min-h-dvh bg-background dark:bg-surface">
      <div className="mx-auto flex min-h-dvh max-w-md flex-col px-4 pb-[max(24px,env(safe-area-inset-bottom))] pt-[max(8px,env(safe-area-inset-top))]">
        <OnboardingForm suggestedName={fbUser.displayName ?? ''} />
      </div>
    </main>
  )
}
