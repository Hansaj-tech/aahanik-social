/**
 * Check saved lifetime Rajipo against the sum of activity_logs.points. Flags
 * drift (a bug, or a row edited by hand) without acting as a live invariant —
 * run it on demand, not on a schedule.
 *
 *   pnpm tsx scripts/reconcile-rajipo.ts            # show mismatches
 *   pnpm tsx scripts/reconcile-rajipo.ts --apply    # correct them
 */
import { config } from 'dotenv'
import { Pool } from '@neondatabase/serverless'

config({ path: '.env.local', quiet: true })
const url = process.env.APP_DATABASE_URL
if (!url) throw new Error('APP_DATABASE_URL is not set (run `vercel env pull` first)')
const apply = process.argv.includes('--apply')
const pool = new Pool({ connectionString: url })

async function main() {
  const { rows } = await pool.query<{ id: string; username: string; rajipo: number; summed: number }>(`
    select u.id, u.username, u.rajipo,
           coalesce((select sum(points) from activity_logs where user_id = u.id), 0)::int as summed
    from users u`)

  const mismatched = rows.filter((r) => r.rajipo !== r.summed)
  for (const r of mismatched) {
    console.log(`@${r.username}: saved ${r.rajipo}, sum of logs ${r.summed} (${r.summed - r.rajipo > 0 ? '+' : ''}${r.summed - r.rajipo})`)
    if (apply) await pool.query(`update users set rajipo = $2 where id = $1 and rajipo = $3`, [r.id, r.summed, r.rajipo])
  }
  console.log(`${rows.length} people checked, ${mismatched.length} ${apply ? 'corrected' : 'mismatched'}.`)
  await pool.end()
}

main()
