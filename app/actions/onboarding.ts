'use server'

import { redirect } from 'next/navigation'
import { revalidatePath } from 'next/cache'
import { z } from 'zod'
import { adminAuth } from '@/lib/firebase-admin'
import { getSession } from '@/lib/dal/session'
import { createUserFromOnboarding, isUsernameAvailable } from '@/lib/dal/users'
import { dateKey, displayName, kshetra, username } from './schemas'
import { isValidTimeZone } from '@/lib/policy'

export async function checkUsernameAction(raw: string): Promise<{ available: boolean; error?: string }> {
  const { uid } = await getSession()
  if (!uid) return { available: false, error: 'Please sign in' }
  const parsed = username.safeParse(raw)
  if (!parsed.success) return { available: false, error: parsed.error.issues[0].message }
  return { available: await isUsernameAvailable(parsed.data) }
}

const onboardingSchema = z.object({
  username,
  displayName,
  kshetra,
  timezone: z.string().max(64).catch('Asia/Kolkata').transform((tz) => (isValidTimeZone(tz) ? tz : 'Asia/Kolkata')),
  birthDate: dateKey.refine((d) => d <= new Date().toISOString().slice(0, 10), 'Enter a valid birthday'),
})

export async function completeOnboardingAction(
  _prev: { error?: string } | undefined,
  formData: FormData,
): Promise<{ error?: string }> {
  const { uid, user } = await getSession()
  if (!uid) redirect('/sign-in')
  if (user) redirect('/')

  const parsed = onboardingSchema.safeParse(Object.fromEntries(formData))
  if (!parsed.success) return { error: parsed.error.issues[0].message }

  const fbUser = await adminAuth().getUser(uid)
  const verifiedEmail = fbUser.emailVerified ? (fbUser.email ?? null) : null

  const res = await createUserFromOnboarding({
    uid,
    verifiedEmail,
    avatarUrl: fbUser.photoURL ?? null,
    ...parsed.data,
  })
  if (!res.ok) return { error: res.error }
  // Without this, the client's router cache can still hold the pre-onboarding "redirect to
  // /onboarding" layout render (cached up to staleTimes.dynamic), bouncing the freshly
  // onboarded user straight back to a blank form instead of /welcome.
  revalidatePath('/', 'layout')
  redirect('/welcome')
}
