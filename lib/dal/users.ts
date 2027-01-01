import 'server-only'
import { adminDb, adminAuth, COL, type UserDoc, type Role as DocRole } from '@/db'
import type { Gender } from '@/lib/constants'
import { birthdaysOn } from '@/lib/birthday'
import { canModerate, escapeLike, isAppAdmin, displayStreak, type Actor, type Role } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { utcDateKey } from '@/lib/policy'
import { logAction } from '@/lib/dal/audit'

/** Fields anyone signed in may see. Rajipo and email are deliberately excluded. */
export type PublicUser = {
  id: string
  username: string
  displayName: string
  gender: Gender | null
  avatarUrl: string | null
  bio: string | null
  kshetra: string
  streak: number
}

function toPublic(u: UserDoc): PublicUser {
  return {
    id: u.uid,
    username: u.username,
    displayName: u.displayName,
    gender: u.gender ?? null,
    avatarUrl: u.avatarUrl,
    bio: u.bio,
    kshetra: u.kshetra,
    streak: displayStreak(u.streak, u.lastSubmittedDate),
  }
}

/** Keeps the stored profile picture pinned to the signed-in Google account's current
 * photo — called on every sign-in (app/api/auth/session/route.ts) so it can never drift
 * from Google or get replaced by anything else. A no-op until onboarding creates the
 * profile doc, and a no-op again once it already matches (most logins). */
export async function syncGoogleAvatar(uid: string, photoURL: string | null): Promise<void> {
  if (!photoURL) return
  const userRef = adminDb().collection(COL.users).doc(uid)
  const snap = await userRef.get()
  const current = snap.data() as UserDoc | undefined
  if (!current || current.avatarUrl === photoURL) return
  await userRef.update({ avatarUrl: photoURL })
}

export async function isUsernameAvailable(username: string): Promise<boolean> {
  const snap = await adminDb().collection(COL.usernames).doc(username.toLowerCase()).get()
  return !snap.exists
}

export interface OnboardingInput {
  uid: string
  verifiedEmail: string | null
  avatarUrl: string | null
  username: string
  displayName: string
  kshetra: string
  timezone: string
  birthDate: string // 'YYYY-MM-DD'
  gender: Gender
}

function bootstrapAdmins(): string[] {
  return (process.env.BOOTSTRAP_ADMIN_EMAILS ?? '')
    .split(',')
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean)
}

/** Create the user doc for a signed-in Firebase account. */
export async function createUserFromOnboarding(input: OnboardingInput): Promise<{ ok: true } | { ok: false; error: string }> {
  const email = input.verifiedEmail?.toLowerCase() ?? null
  const usernameLower = input.username.toLowerCase()
  const userRef = adminDb().collection(COL.users).doc(input.uid)
  const usernameRef = adminDb().collection(COL.usernames).doc(usernameLower)

  return adminDb().runTransaction(async (tx) => {
    const [userSnap, usernameSnap] = await Promise.all([tx.get(userRef), tx.get(usernameRef)])
    if (userSnap.exists) return { ok: true as const } // already onboarded (double submit)
    if (usernameSnap.exists) return { ok: false as const, error: 'That username is taken' }

    const role: DocRole = email && bootstrapAdmins().includes(email) ? 'admin' : 'member'
    const now = new Date()
    const nowIso = now.toISOString()
    const today = utcDateKey(now)
    const doc: UserDoc = {
      uid: input.uid,
      email,
      username: input.username,
      usernameLower,
      displayName: input.displayName,
      displayNameLower: input.displayName.toLowerCase(),
      avatarUrl: input.avatarUrl,
      bio: null,
      kshetra: input.kshetra,
      kshetraChangedAt: null,
      role,
      adminKshetras: [],
      streak: 0,
      rajipo: 0,
      monthlyRajipo: 0,
      monthlyRajipoMonth: monthKey(today),
      weeklyRajipo: 0,
      weeklyRajipoWeek: weekKey(today),
      daysLoggedCount: 0,
      monthlyDaysLoggedCount: 0,
      perfectDaysCount: 0,
      monthlyPerfectDaysCount: 0,
      longestStreak: 0,
      lastSubmittedDate: null,
      timezone: input.timezone,
      birthDate: input.birthDate,
      birthMonthDay: input.birthDate.slice(5),
      gender: input.gender,
      sawLogsNotice: false,
      fcmTokens: [],
      createdAt: nowIso,
    }
    tx.set(usernameRef, { uid: input.uid })
    tx.set(userRef, doc)
    return { ok: true as const }
  })
}

// Changing Kshetra moves your whole lifetime score to another leaderboard
// (history isn't re-attributed per entry), so it's rate-limited.
const KSHETRA_CHANGE_COOLDOWN_DAYS = 30

export async function updateProfile(
  actor: Actor,
  input: { displayName: string; bio: string | null; kshetra: string; username: string; birthDate: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const usernameLower = input.username.toLowerCase()
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const newUsernameRef = adminDb().collection(COL.usernames).doc(usernameLower)

  return adminDb().runTransaction(async (tx) => {
    const userSnap = await tx.get(userRef)
    const current = userSnap.data() as UserDoc
    const usernameChanged = current.usernameLower !== usernameLower
    const usernameSnap = usernameChanged ? await tx.get(newUsernameRef) : null
    if (usernameChanged && usernameSnap!.exists) return { ok: false as const, error: 'That username is taken' }

    const changingKshetra = current.kshetra !== input.kshetra
    if (changingKshetra && current.kshetraChangedAt) {
      const daysSince = (Date.now() - new Date(current.kshetraChangedAt).getTime()) / 86_400_000
      if (daysSince < KSHETRA_CHANGE_COOLDOWN_DAYS) {
        const daysLeft = Math.ceil(KSHETRA_CHANGE_COOLDOWN_DAYS - daysSince)
        return { ok: false as const, error: `You can change Kshetra again in ${daysLeft} day${daysLeft === 1 ? '' : 's'}` }
      }
    }

    if (usernameChanged) {
      tx.delete(adminDb().collection(COL.usernames).doc(current.usernameLower))
      tx.set(newUsernameRef, { uid: actor.id })
    }
    tx.update(userRef, {
      displayName: input.displayName,
      displayNameLower: input.displayName.toLowerCase(),
      bio: input.bio,
      kshetra: input.kshetra,
      username: input.username,
      usernameLower,
      birthDate: input.birthDate,
      birthMonthDay: input.birthDate.slice(5),
      ...(changingKshetra ? { kshetraChangedAt: new Date().toISOString() } : {}),
    })
    return { ok: true as const }
  })
}

/**
 * An admin editing someone else's profile from the admin member-detail view — an app admin
 * can edit anyone, a Kshetra admin only a member whose Kshetra (current or new) they
 * moderate. Same fields as self-service updateProfile, but the Kshetra-change cooldown
 * doesn't apply here: this is a deliberate admin correction, not the self-service loophole
 * that cooldown guards against.
 */
export async function adminUpdateProfile(
  actor: Actor,
  targetUsername: string,
  input: { displayName: string; bio: string | null; kshetra: string; username: string },
): Promise<{ ok: true } | { ok: false; error: string }> {
  const targetSnap = await adminDb().collection(COL.users).where('usernameLower', '==', targetUsername.toLowerCase()).limit(1).get()
  const targetDoc = targetSnap.docs[0]
  if (!targetDoc) return { ok: false, error: 'Member not found' }
  const current = targetDoc.data() as UserDoc
  if (!canModerate(actor, current.kshetra) || !canModerate(actor, input.kshetra)) throw new Error('Not authorized')
  // A Kshetra admin manages members only — never another admin's profile (app admins can edit anyone).
  if (!isAppAdmin(actor) && current.role !== 'member') throw new Error('Not authorized')

  const usernameLower = input.username.toLowerCase()
  const userRef = targetDoc.ref
  const newUsernameRef = adminDb().collection(COL.usernames).doc(usernameLower)

  return adminDb().runTransaction(async (tx) => {
    const usernameChanged = current.usernameLower !== usernameLower
    const usernameSnap = usernameChanged ? await tx.get(newUsernameRef) : null
    if (usernameChanged && usernameSnap!.exists) return { ok: false as const, error: 'That username is taken' }

    const changingKshetra = current.kshetra !== input.kshetra
    if (usernameChanged) {
      tx.delete(adminDb().collection(COL.usernames).doc(current.usernameLower))
      tx.set(newUsernameRef, { uid: current.uid })
    }
    tx.update(userRef, {
      displayName: input.displayName,
      displayNameLower: input.displayName.toLowerCase(),
      bio: input.bio,
      kshetra: input.kshetra,
      username: input.username,
      usernameLower,
      ...(changingKshetra ? { kshetraChangedAt: new Date().toISOString() } : {}),
    })
    return { ok: true as const }
  })
}

export async function getPublicProfile(username: string): Promise<PublicUser | null> {
  const snap = await adminDb().collection(COL.users).where('usernameLower', '==', username.toLowerCase()).limit(1).get()
  const doc = snap.docs[0]?.data() as UserDoc | undefined
  return doc ? toPublic(doc) : null
}

/** Private stats for the signed-in user only. */
export async function getMyStats(actor: Actor) {
  const snap = await adminDb().collection(COL.users).doc(actor.id).get()
  const u = snap.data() as UserDoc | undefined
  return { rajipo: u?.rajipo ?? 0, streak: displayStreak(u?.streak ?? 0, u?.lastSubmittedDate ?? null) }
}

/** Friend search for tagging a Gun. Excludes the actor. Prefix match only
 * (Firestore has no substring/ILIKE equivalent — a real, visible reduction
 * from Postgres's `ILIKE '%q%'`). */
export async function searchUsers(actor: Actor, q: string): Promise<PublicUser[]> {
  const term = escapeLike(q.trim().replace(/^@/, '').toLowerCase())
  if (term.length < 1) return []
  const end = term.slice(0, -1) + String.fromCharCode(term.charCodeAt(term.length - 1) + 1)
  const [byUsername, byName] = await Promise.all([
    adminDb().collection(COL.users).where('usernameLower', '>=', term).where('usernameLower', '<', end).limit(8).get(),
    adminDb().collection(COL.users).where('displayNameLower', '>=', term).where('displayNameLower', '<', end).limit(8).get(),
  ])
  const seen = new Map<string, UserDoc>()
  for (const snap of [...byUsername.docs, ...byName.docs]) {
    const u = snap.data() as UserDoc
    if (u.uid !== actor.id && !seen.has(u.uid)) seen.set(u.uid, u)
  }
  return [...seen.values()].slice(0, 8).map(toPublic)
}

/** Every member of the actor's own Kshetra, for a pick-list next to search when writing a ગુણ. */
export async function listKshetraMembers(actor: Actor): Promise<PublicUser[]> {
  const snap = await adminDb().collection(COL.users).where('kshetra', '==', actor.kshetra).get()
  return snap.docs
    .map((d) => d.data() as UserDoc)
    .filter((u) => u.uid !== actor.id)
    .map(toPublic)
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

/** Whose birthday is today, for the Feed's birthday list and its own page. 'kshetra' (default)
 * reuses the kshetra equality query (same index as listKshetraMembers) and filters in JS — a
 * Kshetra is small, so no new composite index is needed for the birthMonthDay check. 'everyone'
 * queries birthMonthDay directly instead (plain single-field equality, already indexed), since
 * there's no kshetra bound to pull the whole collection into JS against.
 * `today` is the date where the person looking is. */
export async function getBirthdaysToday(actor: Actor, today: string, scope: 'kshetra' | 'everyone' = 'kshetra'): Promise<PublicUser[]> {
  const monthDays = birthdaysOn(today)
  if (scope === 'everyone') {
    const snap = await adminDb().collection(COL.users).where('birthMonthDay', 'in', monthDays).get()
    return snap.docs
      .map((d) => d.data() as UserDoc)
      .map(toPublic)
      .sort((a, b) => a.displayName.localeCompare(b.displayName))
  }
  const snap = await adminDb().collection(COL.users).where('kshetra', '==', actor.kshetra).get()
  return snap.docs
    .map((d) => d.data() as UserDoc)
    .filter((u) => u.birthMonthDay && monthDays.includes(u.birthMonthDay))
    .map(toPublic)
    .sort((a, b) => a.displayName.localeCompare(b.displayName))
}

/** Saves what an already-onboarded member wasn't asked when they joined — same storage as
 * onboarding's own fields, just a later entry point. Never overwrites: gender is set once and
 * can't be changed, and this is the only way in besides sign-up. */
export async function setMissingDetails(actor: Actor, { birthDate, gender }: { birthDate?: string; gender?: Gender }): Promise<void> {
  const ref = adminDb().collection(COL.users).doc(actor.id)
  await adminDb().runTransaction(async (tx) => {
    const me = (await tx.get(ref)).data() as UserDoc
    tx.update(ref, {
      ...(birthDate && !me.birthDate && { birthDate, birthMonthDay: birthDate.slice(5) }),
      ...(gender && !me.gender && { gender }),
    })
  })
}

/**
 * Hard delete: permanently removes the user doc, every subcollection under it (activity
 * logs, bonus completions, perfect days, reminders, etc.), the username reservation, and
 * the Firebase Auth account itself. Any ગુણ this person wrote or received isn't deleted —
 * it just renders with a "[deleted]" author/subject (lib/dal/guns.ts's toPerson already
 * handles a missing user doc), so other members' history doesn't break.
 *
 * Firestore cleanup runs before the Auth account is removed: if it fails partway, the
 * account can still sign in and retry, instead of being locked out with orphaned data.
 */
export async function deleteAccount(actor: Actor): Promise<void> {
  const userRef = adminDb().collection(COL.users).doc(actor.id)
  const snap = await userRef.get()
  const u = snap.data() as UserDoc | undefined
  if (u) await adminDb().collection(COL.usernames).doc(u.usernameLower).delete()
  await adminDb().recursiveDelete(userRef)
  await adminAuth().deleteUser(actor.id).catch(() => {
    /* Auth account already gone (e.g. a retried delete) — the Firestore cleanup above is what matters. */
  })
}

// ---------- App-admin role management ----------

export async function listStaff(actor: Actor) {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const snap = await adminDb().collection(COL.users).where('role', '!=', 'member').orderBy('role').orderBy('username').get()
  return snap.docs.map((d) => {
    const u = d.data() as UserDoc
    return { ...toPublic(u), role: u.role, adminKshetras: u.adminKshetras }
  })
}

export async function setRole(
  actor: Actor,
  username: string,
  role: Role,
  adminKshetras: string[],
): Promise<{ ok: true } | { ok: false; error: string }> {
  if (!isAppAdmin(actor)) return { ok: false, error: 'Not authorized' }
  const snap = await adminDb().collection(COL.users).where('usernameLower', '==', username.toLowerCase()).limit(1).get()
  const targetDoc = snap.docs[0]
  if (!targetDoc) return { ok: false, error: 'No user with that username' }
  const target = targetDoc.data() as UserDoc
  if (target.uid === actor.id && role !== 'admin') return { ok: false, error: "You can't remove your own admin role" }
  const nextKshetras = role === 'kshetra_admin' ? adminKshetras : []

  await adminDb().runTransaction(async (tx) => {
    tx.update(targetDoc.ref, { role, adminKshetras: nextKshetras })
    await logAction(tx, actor, 'set_role', username, { role: target.role, adminKshetras: target.adminKshetras }, { role, adminKshetras: nextKshetras })
  })
  return { ok: true }
}
