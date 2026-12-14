'use server'

import { redirect } from 'next/navigation'
import { currentUser } from '@clerk/nextjs/server'
import { z } from 'zod'
import { getSession } from '@/lib/dal/session'
import { createUserFromOnboarding, isUsernameAvailable } from '@/lib/dal/users'
import { displayName, kshetra, username } from './schemas'
import { isValidTimeZone } from '@/lib/policy'

export async function checkUsernameAction(raw: string): Promise<{ available: boolean; error?: string }> {
  const { clerkId } = await getSession()
  if (!clerkId) return { available: false, error: 'Please sign in' }
  const parsed = username.safeParse(raw)
  if (!parsed.success) return { available: false, error: parsed.error.issues[0].message }
  return { available: await isUsernameAvailable(parsed.data) }
}

const onboardingSchema = z.object({
  username,
  displayName,
  kshetra,
  timezone: z.string().max(64).catch('Asia/Kolkata').transform((tz) => (isValidTimeZone(tz) ? tz : 'Asia/Kolkata')),
})

export async function completeOnboardingAction(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const { clerkId, user } = await getSession()
  if (!clerkId) redirect('/sign-in')
  if (user) redirect('/')

  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const clerk = await currentUser()
  if (!clerk) redirect('/sign-in')
  const primary = clerk.emailAddresses.find((e) => e.id === clerk.primaryEmailAddressId)
  const verifiedEmail = primary?.verification?.status === 'verified' ? primary.emailAddress : null

  const res = await createUserFromOnboarding({
    clerkId,
    verifiedEmail,
    avatarUrl: clerk.imageUrl ?? null,
    ...parsed.data,
  })
  if (!res.ok) return { error: res.error }
  redirect('/')
}
