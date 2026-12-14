import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import { getSession } from '@/lib/dal/session'
import { OnboardingForm } from '@/components/onboarding-form'

export default async function OnboardingPage() {
  const { clerkId, user } = await getSession()
  if (!clerkId) redirect('/sign-in')
  if (user) redirect('/')
  const clerk = await currentUser()
  const suggested = (clerk?.username ?? clerk?.firstName ?? '')
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, '')
    .slice(0, 20)
  const name = [clerk?.firstName, clerk?.lastName].filter(Boolean).join(' ')

  return (
    <div className="min-h-screen bg-white">
      <div className="h-3 bg-kesar" aria-hidden />
      <div className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-[40px] font-extrabold">Jai Swaminarayan</h1>
        <p className="mt-2 text-[17px] text-muted-foreground">Choose how friends will find you. You can change this later.</p>
        <div className="mt-8">
          <OnboardingForm suggestedUsername={suggested} suggestedName={name} />
        </div>
      </div>
    </div>
  )
}
