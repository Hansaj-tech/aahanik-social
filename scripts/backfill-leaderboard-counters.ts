/**
 * One-time migration: populate the denormalized leaderboard counters
 * (daysLoggedCount, monthlyDaysLoggedCount, perfectDaysCount, monthlyPerfectDaysCount)
 * on every existing user doc, by counting their activityLogs/perfectDays
 * subcollections once. After this runs, lib/dal/tracker.ts's setActivity keeps
 * these counters current on every tick — this script never needs to run again
 * for users created after it, only for docs written before these fields existed.
 *
 * Safe to re-run: it always recomputes from the subcollections, so it's
 * idempotent regardless of how many times, or in what order, it's run.
 *
 *   pnpm tsx scripts/backfill-leaderboard-counters.ts
 */
import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { adminDb } from './admin'
import { monthKey } from '../lib/rajipo-period'

async function main() {
  const db = adminDb()
  const usersSnap = await db.collection('users').get()
  const thisMonth = monthKey(new Date().toISOString().slice(0, 10))

  let updated = 0
  for (const userDoc of usersSnap.docs) {
    const [logsSnap, perfectSnap] = await Promise.all([
      userDoc.ref.collection('activityLogs').get(),
      userDoc.ref.collection('perfectDays').get(),
    ])
    const isThisMonth = (id: string) => monthKey(id) === thisMonth // doc id is the date key
    const daysLoggedCount = logsSnap.size
    const monthlyDaysLoggedCount = logsSnap.docs.filter((d) => isThisMonth(d.id)).length
    const perfectDaysCount = perfectSnap.size
    const monthlyPerfectDaysCount = perfectSnap.docs.filter((d) => isThisMonth(d.id)).length

    await userDoc.ref.update({ daysLoggedCount, monthlyDaysLoggedCount, perfectDaysCount, monthlyPerfectDaysCount })
    updated++
  }
  console.log(`Backfilled leaderboard counters for ${updated} of ${usersSnap.size} users`)
}

main().then(() => process.exit(0))
