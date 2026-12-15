/**
 * Recalculate saved streaks with the current rule: days in a row with at least
 * one main task ticked. Needed once, because saved streaks only update when a
 * person next ticks a main task.
 *
 *   pnpm tsx scripts/recompute-streaks.ts            # show what would change
 *   pnpm tsx scripts/recompute-streaks.ts --apply    # save it
 *
 * Only raises: people whose imported streak has no daily history keep it.
 */
import { config } from 'dotenv'
import { Pool } from '@neondatabase/serverless'
import { activeDateFor, displayStreak, streakFromDates } from '../lib/policy'

config({ path: '.env.local', quiet: true })
const url = process.env.APP_DATABASE_URL
if (!url) throw new Error('APP_DATABASE_URL is not set (run `vercel env pull` first)')
const apply = process.argv.includes('--apply')
const pool = new Pool({ connectionString: url })

async function main() {
  const { rows } = await pool.query<{ id: string; timezone: string; streak: number; last: string | null; days: string[] | null }>(`
    select u.id, u.timezone, u.streak, u.last_submitted_date::text as last,
           (select array_agg(distinct l.date::text) from activity_logs l join activities a on a.id = l.activity_id
            where l.user_id = u.id and a.kind = 'main') as days
    from users u`)
  let changed = 0
  for (const u of rows) {
    const days = (u.days ?? []).sort()
    const streak = streakFromDates(days, activeDateFor(u.timezone))
    if (streak <= displayStreak(u.streak, u.last)) continue
    changed++
    // The "still the same" check skips anyone who ticked something since we read their row.
    if (apply)
      await pool.query(
        `update users set streak = $2, longest_streak = greatest(longest_streak, $2), last_submitted_date = $3
         where id = $1 and streak = $4 and last_submitted_date is not distinct from $5::date`,
        [u.id, streak, days.at(-1), u.streak, u.last],
      )
  }
  console.log(`${rows.length} people checked, ${changed} ${apply ? 'updated' : 'would get a longer streak'}.`)
  await pool.end()
}

main()
