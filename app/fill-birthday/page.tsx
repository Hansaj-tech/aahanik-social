import { redirect } from 'next/navigation'
import { getSession } from '@/lib/dal/session'
import { FillBirthdayForm } from '@/components/fill-birthday-form'

export default async function FillBirthdayPage() {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (!user) redirect('/onboarding')
  // Already has one (a repeat visit, or filled on another device) — nothing left to ask.
  if (user.birthDate) redirect('/feed')

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-display font-display">When’s your birthday?</h1>
        <p className="mt-2 text-body text-muted-foreground">You joined before Aahanik started asking this. Your Kshetra will see it on the day, so they can wish you.</p>
        <div className="mt-8">
          <FillBirthdayForm />
        </div>
      </div>
    </div>
  )
}
