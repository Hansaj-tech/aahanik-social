import dns from 'node:dns'
import { config } from 'dotenv'
import { Pool } from '@neondatabase/serverless'

// This machine's default resolver can't see Neon's hostname; a public
// resolver can. Only affects this one-off script's process.
dns.setServers(['8.8.8.8', '1.1.1.1'])
import { drizzle } from 'drizzle-orm/neon-serverless'
import { migrate } from 'drizzle-orm/neon-serverless/migrator'

config({ path: '.env.local', quiet: true })
const url = process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL
if (!url) throw new Error('No DATABASE_URL set')

async function main() {
  const pool = new Pool({ connectionString: url })
  const db = drizzle({ client: pool })
  try {
    await migrate(db, { migrationsFolder: './drizzle' })
    console.log('Migrations applied successfully.')
  } catch (err) {
    console.error('Migration failed:', err)
    process.exitCode = 1
  } finally {
    await pool.end()
  }
}

main()
