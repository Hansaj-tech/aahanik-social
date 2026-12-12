import { redirect } from 'next/navigation'
import Image from 'next/image'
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
    <div className="flex min-h-screen flex-col items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <div className="mb-6 text-center">
          <Image src="/baps-logo.png" alt="BAPS Swaminarayan logo" width={64} height={64} className="mx-auto mb-4 object-contain" />
          <h1 className="text-2xl font-bold">Jai Swaminarayan 🙏</h1>
          <p className="mt-1 text-muted-foreground">Set up your profile to get started</p>
        </div>
        <OnboardingForm suggestedUsername={suggested} suggestedName={name} />
      </div>
    </div>
  )
}
