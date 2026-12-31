/**
 * Pre-launch data reset. Wipes test/demo content and every user's activity
 * progress, while keeping: Firebase Auth accounts (nobody has to sign in
 * again), every user doc's identity fields (username, displayName, email,
 * avatarUrl, bio, kshetra, timezone, fcmTokens), and — importantly — each
 * user's `role`/`adminKshetras`, so existing admins and Kshetra admins keep
 * their permissions after the reset. Task/activity definitions and the
 * Home-screen content config (lib/dal/config.ts) are left untouched.
 *
 * What this deletes:
 *   - every doc in `guns` (recursively — takes their `praises`/`comments` subcollections with it)
 *   - every doc in `announcements`
 *   - every doc in `adminActions` (the audit log)
 *   - every user's `activityLogs`, `bonusTaskCompletions`, `perfectDays`, `seenAnnouncements` subcollections
 *
 * What this resets to defaults, on every user doc:
 *   - streak, rajipo, monthlyRajipo, weeklyRajipo, daysLoggedCount,
 *     monthlyDaysLoggedCount, perfectDaysCount, monthlyPerfectDaysCount,
 *     longestStreak → 0
 *   - monthlyRajipoMonth, weeklyRajipoWeek → '' (lazily recomputed on the next tick)
 *   - lastSubmittedDate → null
 *   - lastCelebratedBadgeIndex → -1 (so badge celebrations replay naturally from a rajipo of 0)
 *
 * Left alone: `activities` (task definitions), `config` (Home-screen content),
 * `usernames` (reservation docs), each user's `reminders` subcollection,
 * Chaturmas collections/subcollections — none of these were in scope.
 *
 * Dry run by default — prints exactly what it would do and writes nothing.
 * Add --confirm to actually perform the reset.
 *
 *   pnpm tsx scripts/reset-launch-data.ts            # dry run
 *   pnpm tsx scripts/reset-launch-data.ts --confirm   # actually wipes data
 */
import { config as loadEnv } from 'dotenv'
loadEnv({ path: '.env.local', quiet: true })

import { adminDb } from './admin'
import type { UserDoc } from '../db/types'

const CONFIRM = process.argv.includes('--confirm')

const USER_RESET_FIELDS = {
  streak: 0,
  rajipo: 0,
  monthlyRajipo: 0,
  monthlyRajipoMonth: '',
  weeklyRajipo: 0,
  weeklyRajipoWeek: '',
  daysLoggedCount: 0,
  monthlyDaysLoggedCount: 0,
  perfectDaysCount: 0,
  monthlyPerfectDaysCount: 0,
  longestStreak: 0,
  lastSubmittedDate: null,
  lastCelebratedBadgeIndex: -1,
} as const satisfies Partial<UserDoc>

async function deleteCollection(db: FirebaseFirestore.Firestore, path: string, label: string): Promise<number> {
  const snap = await db.collection(path).get()
  console.log(`${label}: ${snap.size} doc(s)${CONFIRM ? '' : ' (dry run — not deleted)'}`)
  if (CONFIRM) for (const doc of snap.docs) await db.recursiveDelete(doc.ref)
  return snap.size
}

async function main() {
  const db = adminDb()
  console.log(CONFIRM ? '--- RESETTING (writes are live) ---' : '--- DRY RUN (no writes will happen; pass --confirm to actually run this) ---')

  await deleteCollection(db, 'guns', 'guns (+ praises/comments)')
  await deleteCollection(db, 'announcements', 'announcements')
  await deleteCollection(db, 'adminActions', 'adminActions (audit log)')

  const usersSnap = await db.collection('users').get()
  console.log(`users: ${usersSnap.size} doc(s) — resetting progress fields, clearing activityLogs/bonusTaskCompletions/perfectDays/seenAnnouncements, keeping role/adminKshetras/identity`)

  let subcollectionsCleared = 0
  for (const userDoc of usersSnap.docs) {
    const u = userDoc.data() as UserDoc
    const roleNote = u.role !== 'member' ? ` (${u.role}${u.adminKshetras.length ? `: ${u.adminKshetras.join(', ')}` : ''})` : ''
    console.log(`  ${u.username}${roleNote}`)

    for (const sub of ['activityLogs', 'bonusTaskCompletions', 'perfectDays', 'seenAnnouncements', 'summary']) {
      const subSnap = await userDoc.ref.collection(sub).get()
      if (CONFIRM) for (const d of subSnap.docs) await d.ref.delete()
      subcollectionsCleared += subSnap.size
    }
    if (CONFIRM) await userDoc.ref.update(USER_RESET_FIELDS)
  }
  console.log(`  → ${subcollectionsCleared} subcollection doc(s) across all users${CONFIRM ? '' : ' (dry run — not deleted)'}`)

  if (!CONFIRM) console.log('\nNothing was written. Re-run with --confirm to actually perform this reset.')
  else console.log('\nDone.')
}

main().then(() => process.exit(0))
