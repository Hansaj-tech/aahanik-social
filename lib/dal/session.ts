import 'server-only'
import { cache } from 'react'
import { redirect } from 'next/navigation'
import { auth } from '@clerk/nextjs/server'
import { eq } from 'drizzle-orm'
import { db, schema } from '@/db'
import type { Actor } from '@/lib/policy'

export type CurrentUser = typeof schema.users.$inferSelect

/**
 * Resolve the signed-in Clerk session to our user row. Cached per request.
 * This (not proxy.ts) is the security boundary: every DAL entry point calls it.
 */
export const getSession = cache(async (): Promise<{ clerkId: string | null; user: CurrentUser | null }> => {
  const { userId } = await auth()
  if (!userId) return { clerkId: null, user: null }
  const [user] = await db.select().from(schema.users).where(eq(schema.users.clerkId, userId)).limit(1)
  return { clerkId: userId, user: user ?? null }
})

export class AuthError extends Error {
  constructor(message = 'Not authorized') {
    super(message)
    this.name = 'AuthError'
  }
}

/** For pages: redirect when signed out or not onboarded. */
export async function requireUserPage(): Promise<CurrentUser> {
  const { clerkId, user } = await getSession()
  if (!clerkId) redirect('/sign-in')
  if (!user) redirect('/onboarding')
  return user
}

/** For server actions: throw instead of redirecting. */
export async function requireUser(): Promise<CurrentUser> {
  const { user } = await getSession()
  if (!user) throw new AuthError('Please sign in')
  return user
}

export function toActor(u: CurrentUser): Actor {
  return { id: u.id, role: u.role, kshetra: u.kshetra, adminKshetras: u.adminKshetras }
}
