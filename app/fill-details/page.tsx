import { redirect } from 'next/navigation'
import { getSession } from '@/lib/dal/session'
import { FillDetailsForm } from '@/components/fill-details-form'

export default async function FillDetailsPage() {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (!user) redirect('/onboarding')
  const ask = { gender: !user.gender, birthDate: !user.birthDate }
  // A repeat visit, or filled in on another device: nothing left to ask.
  if (!ask.gender && !ask.birthDate) redirect('/')

  return (
    <div className="min-h-dvh bg-background">
      <div className="mx-auto max-w-md px-4 py-10">
        <h1 className="text-display font-display">{ask.gender && ask.birthDate ? 'Two quick questions' : 'One quick question'}</h1>
        <p className="mt-2 text-body text-muted-foreground">You joined before Aahanik asked this. You can change it later in Settings.</p>
        <div className="mt-8">
          <FillDetailsForm ask={ask} />
        </div>
      </div>
    </div>
  )
}
