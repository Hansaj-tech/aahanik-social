import 'server-only'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as schema from './schema'

// Pooled WebSocket connection: supports interactive transactions, which we
// need for points/streak and praise counters. TLS is enforced by Neon.
const globalForDb = globalThis as unknown as { pool?: Pool }
const pool = globalForDb.pool ?? new Pool({ connectionString: process.env.APP_DATABASE_URL ?? process.env.DATABASE_URL })
if (process.env.NODE_ENV !== 'production') globalForDb.pool = pool

export const db = drizzle({ client: pool, schema })
export type DB = typeof db
export { schema }
export type { AppConfigData } from "./schema"
