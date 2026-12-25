import { redirect } from 'next/navigation'
import { adminAuth } from '@/lib/firebase-admin'
import { getSession } from '@/lib/dal/session'
import { OnboardingForm } from '@/components/onboarding-form'

export default async function OnboardingPage() {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (user) redirect('/')
  const fbUser = await adminAuth().getUser(uid)
  const name = fbUser.displayName ?? ''
  const suggested = name
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-display font-display">Jai Swaminarayan</h1>
        <p className="mt-2 text-body text-muted-foreground">Choose how friends will find you. You can change this later.</p>
        <div className="mt-8">
          <OnboardingForm suggestedUsername={suggested} suggestedName={name} />
        </div>
      </div>
    </div>
  )
}
