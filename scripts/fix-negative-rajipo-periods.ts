/**
 * One-time data fix: lib/dal/tracker.ts's rajipoPeriodPatch didn't floor monthlyRajipo/
 * weeklyRajipo at 0 (unlike its sibling lib/rajipo-period.ts's rajipoAwardPatch, which
 * always has), so unticking a task — especially from a backfilled past day — could push
 * either below zero. The code is now fixed (both floored at Math.max(0, ...)); this script
 * clamps any value that already went negative before that fix.
 *
 * Safe to re-run: it only touches docs currently below 0, setting them to exactly 0.
 *
 *   pnpm tsx scripts/fix-negative-rajipo-periods.ts
 */
import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { adminDb } from './admin'

async function main() {
  const db = adminDb()
  const usersSnap = await db.collection('users').get()

  let fixed = 0
  for (const userDoc of usersSnap.docs) {
    const u = userDoc.data() as { monthlyRajipo?: number; weeklyRajipo?: number; username?: string }
    const patch: Record<string, number> = {}
    if ((u.monthlyRajipo ?? 0) < 0) patch.monthlyRajipo = 0
    if ((u.weeklyRajipo ?? 0) < 0) patch.weeklyRajipo = 0
    if (Object.keys(patch).length === 0) continue

    console.log(`${u.username ?? userDoc.id}: monthlyRajipo ${u.monthlyRajipo ?? 0} -> ${patch.monthlyRajipo ?? u.monthlyRajipo}, weeklyRajipo ${u.weeklyRajipo ?? 0} -> ${patch.weeklyRajipo ?? u.weeklyRajipo}`)
    await userDoc.ref.update(patch)
    fixed++
  }
  console.log(`Fixed ${fixed} of ${usersSnap.size} users`)
}

main().then(() => process.exit(0))
