import 'server-only'
import { and, eq, ilike, isNull, ne, or, sql } from 'drizzle-orm'
import { db, schema } from '@/db'
import { escapeLike, isAppAdmin, displayStreak, type Actor, type Role } from '@/lib/policy'
import { logAction } from '@/lib/dal/audit'

const { users, legacyUsers, activityLogs, activities } = schema

/** Fields anyone signed in may see. Rajipo and email are deliberately excluded. */
export const publicUserColumns = {
  id: users.id,
  username: users.username,
  displayName: users.displayName,
  avatarUrl: users.avatarUrl,
  bio: users.bio,
  kshetra: users.kshetra,
  streak: users.streak,
  lastSubmittedDate: users.lastSubmittedDate,
}

export type PublicUser = {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
  kshetra: string
  streak: number
}

function toPublic(u: {
  id: string
  username: string
  displayName: string
  avatarUrl: string | null
  bio: string | null
  kshetra: string
  streak: number
  lastSubmittedDate: string | null
}): PublicUser {
  const { lastSubmittedDate, ...rest } = u
  return { ...rest, streak: displayStreak(u.streak, lastSubmittedDate) }
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const [row] = await db.select({ id: users.id }).from(users).where(eq(users.username, username)).limit(1)
  return !row
}

export interface OnboardingInput {
  clerkId: string
  verifiedEmail: string | null
  avatarUrl: string | null
  username: string
  displayName: string
  kshetra: string
  timezone: string
}

function bootstrapAdmins(): string[] {
  return (process.env.BOOTSTRAP_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

/**
 * Create the user row for a signed-in Clerk account. If an unclaimed legacy
 * (Firebase) account exists for the same *verified* email, carry over its
 * Rajipo, streak, role and daily logs.
 */
export async function createUserFromOnboarding(input: OnboardingInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = input.verifiedEmail?.toLowerCase() ?? null
  try {
    await db.transaction(async (tx) => {
      const legacy = email
        ? (
            await tx
              .select()
              .from(legacyUsers)
              .where(and(eq(legacyUsers.email, email), isNull(legacyUsers.claimedBy)))
              .for('update')
              .limit(1)
          )[0]
        : undefined

      let role: Role = 'member'
      let adminKshetras: string[] = []
      if (legacy?.isAdmin || (email && bootstrapAdmins().includes(email))) role = 'admin'
      else if (legacy?.isKshetraAdmin) {
        role = 'kshetra_admin'
        adminKshetras = legacy.adminKshetras?.length ? legacy.adminKshetras : legacy.kshetra ? [legacy.kshetra] : []
      }

      const [created] = await tx
        .insert(users)
        .values({
          clerkId: input.clerkId,
          email,
          username: input.username,
          displayName: input.displayName,
          avatarUrl: input.avatarUrl,
          kshetra: input.kshetra,
          timezone: input.timezone,
          role,
          adminKshetras,
          rajipo: legacy?.wallet ?? 0,
          streak: legacy?.streak ?? 0,
        })
        .returning({ id: users.id })

      if (legacy) {
        // Re-create the live app's per-day ticks for tasks that exist here.
        const known = new Set((await tx.select({ id: activities.id }).from(activities)).map((a) => a.id))
        const rows = (legacy.dailyLogs ?? []).flatMap((day) =>
          /^\d{4}-\d{2}-\d{2}$/.test(day.date)
            ? Object.entries(day.activities ?? {})
                .filter(([id, pts]) => known.has(id) && Number.isFinite(pts))
                .map(([id, pts]) => ({ userId: created.id, date: day.date, activityId: id, points: Math.max(0, Math.min(1000, Math.round(pts))) }))
            : [],
        )
        for (let i = 0; i < rows.length; i += 500) {
          await tx.insert(activityLogs).values(rows.slice(i, i + 500)).onConflictDoNothing()
        }
        await tx
          .update(users)
          .set({ longestStreak: legacy.longestStreak, lastSubmittedDate: legacy.lastCompletedDate })
          .where(eq(users.id, created.id))
        await tx.update(legacyUsers).set({ claimedBy: created.id }).where(eq(legacyUsers.email, legacy.email))
      }
    })
    return { ok: true }
  } catch (e) {
    const msg = String((e as { cause?: { message?: string } }).cause?.message ?? (e as Error).message)
    if (msg.includes('users_username_unique')) return { ok: false, error: 'That username is taken' }
    if (msg.includes('users_clerk_id_unique')) return { ok: true } // already onboarded (double submit)
    throw e
  }
}

// Changing Kshetra moves your whole lifetime score to another leaderboard
// (history isn't re-attributed per entry), so it's rate-limited.
const KSHETRA_CHANGE_COOLDOWN_DAYS = 30

export async function updateProfile(
  actor: Actor,
  input: { displayName: string; bio: string | null; kshetra: string; username: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  try {
    return await db.transaction(async (tx) => {
      const [current] = await tx
        .select({ kshetra: users.kshetra, kshetraChangedAt: users.kshetraChangedAt })
        .from(users)
        .where(eq(users.id, actor.id))
        .for('update')
      const changingKshetra = !!current && current.kshetra !== input.kshetra
      if (changingKshetra && current.kshetraChangedAt) {
        const daysSince = (Date.now() - current.kshetraChangedAt.getTime()) / 86_400_000
        if (daysSince < KSHETRA_CHANGE_COOLDOWN_DAYS) {
          const daysLeft = Math.ceil(KSHETRA_CHANGE_COOLDOWN_DAYS - daysSince)
          return { ok: false as const, error: `You can change Kshetra again in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` }
        }
      }
      await tx
        .update(users)
        .set({
          displayName: input.displayName,
          bio: input.bio,
          kshetra: input.kshetra,
          username: input.username,
          ...(changingKshetra ? { kshetraChangedAt: sql`now()` } : {}),
        })
        .where(eq(users.id, actor.id))
      return { ok: true as const }
    })
  } catch (e) {
    const msg = String((e as { cause?: { message?: string } }).cause?.message ?? (e as Error).message)
    if (msg.includes('users_username_unique')) return { ok: false, error: 'That username is taken' }
    throw e
  }
}

export async function getPublicProfile(username: string): Promise<PublicUser | null> {
  const [u] = await db.select(publicUserColumns).from(users).where(eq(users.username, username)).limit(1)
  return u ? toPublic(u) : null
}

/** Private stats for the signed-in user only. */
export async function getMyStats(actor: Actor) {
  const [u] = await db
    .select({ rajipo: users.rajipo, streak: users.streak, lastSubmittedDate: users.lastSubmittedDate })
    .from(users)
    .where(eq(users.id, actor.id))
    .limit(1)
  return { rajipo: u?.rajipo ?? 0, streak: displayStreak(u?.streak ?? 0, u?.lastSubmittedDate ?? null) }
}

/** Friend search for tagging a Gun. Excludes the actor. */
export async function searchUsers(actor: Actor, q: string): Promise<PublicUser[]> {
  const term = escapeLike(q.trim().replace(/^@/, '').toLowerCase())
  if (term.length < 1) return []
  const rows = await db
    .select(publicUserColumns)
    .from(users)
    .where(and(ne(users.id, actor.id), or(ilike(users.username, `${term}%`), ilike(users.displayName, `%${term}%`))))
    .orderBy(sql`${users.username} ilike ${term + '%'} desc`, users.username)
    .limit(8)
  return rows.map(toPublic)
}

// ---------- App-admin role management ----------

export async function listStaff(actor: Actor) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  return db
    .select({ ...publicUserColumns, role: users.role, adminKshetras: users.adminKshetras })
    .from(users)
    .where(ne(users.role, 'member'))
    .orderBy(users.username)
}

export async function setRole(
  actor: Actor,
  username: string,
  role: Role,
  adminKshetras: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isAppAdmin(actor)) return { ok: false, error: 'Not authorized' }
  const [target] = await db.select({ id: users.id, role: users.role, adminKshetras: users.adminKshetras }).from(users).where(eq(users.username, username)).limit(1)
  if (!target) return { ok: false, error: 'No user with that username' }
  if (target.id === actor.id && role !== 'admin') return { ok: false, error: "You can't remove your own admin role" }
  const nextKshetras = role === 'kshetra_admin' ? adminKshetras : []
  await db.transaction(async (tx) => {
    await tx.update(users).set({ role, adminKshetras: nextKshetras }).where(eq(users.id, target.id))
    await logAction(
      tx,
      actor,
      'set_role',
      username,
      { role: target.role, adminKshetras: target.adminKshetras },
      { role, adminKshetras: nextKshetras },
    )
  })
  return { ok: true }
}
