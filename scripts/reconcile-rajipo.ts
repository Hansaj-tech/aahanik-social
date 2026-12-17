/**
 * Read-only audit: recomputes each user's rajipo, streak and longestStreak straight
 * from their activityLogs/perfectDays subcollections, and diffs that against the
 * denormalized fields stored on the user doc. Prints mismatches only — does not
 * write anything. Run on demand after anything that touches scoring looks off.
 *
 *   pnpm tsx scripts/reconcile-rajipo.ts
 */
import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { adminDb } from './admin'
import { activeDateFor, streakFromDates } from '../lib/policy'
import type { UserDoc, ActivityLogDoc } from '../db/types'

async function main() {
  const db = adminDb()
  const usersSnap = await db.collection('users').get()

  let mismatches = 0
  for (const userDoc of usersSnap.docs) {
    const u = userDoc.data() as UserDoc
    const [logsSnap, perfectSnap] = await Promise.all([
      userDoc.ref.collection('activityLogs').get(),
      userDoc.ref.collection('perfectDays').get(),
    ])

    const computedRajipo = logsSnap.docs.reduce((n, d) => n + (d.data() as ActivityLogDoc).totalPoints, 0)
    const perfectDates = perfectSnap.docs.map((d) => d.id)
    const activeDate = activeDateFor(u.timezone)
    const computedStreak = streakFromDates(perfectDates, activeDate)
    const computedLongest = Math.max(computedStreak, u.longestStreak)

    const diffs: string[] = []
    if (computedRajipo !== u.rajipo) diffs.push(`rajipo stored=${u.rajipo} computed=${computedRajipo}`)
    if (computedStreak !== u.streak) diffs.push(`streak stored=${u.streak} computed=${computedStreak}`)
    if (computedLongest !== u.longestStreak) diffs.push(`longestStreak stored=${u.longestStreak} computed=${computedLongest}`)

    if (diffs.length > 0) {
      mismatches++
      console.log(`@${u.username}: ${diffs.join(', ')}`)
    }
  }
  console.log(`\n${mismatches} of ${usersSnap.size} users have a mismatch.`)
}

main().then(() => process.exit(0))
