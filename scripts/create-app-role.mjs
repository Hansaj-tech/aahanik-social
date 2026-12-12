// One-time setup: create a least-privilege Postgres role for the running app
// (DML only, no DDL), and store its connection string as APP_DATABASE_URL in
// .env.local and in Vercel (all environments). The password is never printed.
import { randomBytes } from 'node:crypto'
import { appendFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { config } from 'dotenv'
import { Pool } from '@neondatabase/serverless'

config({ path: '.env.local' })
if (process.env.APP_DATABASE_URL) {
  console.log('APP_DATABASE_URL already set; nothing to do.')
  process.exit(0)
}
const owner = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED })
const role = 'aahanik_app'
const password = randomBytes(24).toString('base64url')

await owner.query(`DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = '${role}') THEN
    CREATE ROLE ${role} LOGIN;
  END IF;
END $$;`)
await owner.query(`ALTER ROLE ${role} WITH LOGIN PASSWORD '${password}'`)
const db = (await owner.query('select current_database() as d')).rows[0].d
await owner.query(`REVOKE CREATE ON SCHEMA public FROM PUBLIC`)
await owner.query(`GRANT CONNECT ON DATABASE "${db}" TO ${role}`)
await owner.query(`GRANT USAGE ON SCHEMA public TO ${role}`)
await owner.query(`GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO ${role}`)
await owner.query(`GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO ${role}`)
await owner.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ${role}`)
await owner.query(`ALTER DEFAULT PRIVILEGES IN SCHEMA public GRANT USAGE, SELECT ON SEQUENCES TO ${role}`)
// The app never needs to read migration bookkeeping.
await owner.query(`REVOKE ALL ON ALL TABLES IN SCHEMA drizzle FROM ${role}`).catch(() => {})
await owner.end()

const url = new URL(process.env.DATABASE_URL)
url.username = role
url.password = password
const appUrl = url.toString()

appendFileSync('.env.local', `\nAPP_DATABASE_URL="${appUrl}"\n`)
// Sensitive vars can't target Development. The empty arg means "all Preview branches".
const targets = [
  ['production', '--sensitive'],
  ['preview', '', '--sensitive'],
  ['development'],
]
for (const [env, ...extra] of targets) {
  execFileSync('vercel', ['env', 'add', 'APP_DATABASE_URL', env, ...extra, '--value', appUrl, '--yes', '--force', '--non-interactive'], {
    stdio: ['ignore', 'ignore', 'inherit'],
  })
}
console.log(`Role ${role} ready; APP_DATABASE_URL stored locally and in Vercel.`)
