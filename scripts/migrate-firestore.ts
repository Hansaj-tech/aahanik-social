/**
 * One-time import of the old Firebase (Firestore) data into Neon.
 *
 *   FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts          # dry run
 *   FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts --apply  # write
 *
 * Users are NOT created directly: each old account goes into `legacy_users`
 * keyed by its Google email. When that person signs in with Clerk using the
 * same *verified* email and finishes onboarding, their Rajipo, streak, role
 * and daily logs are carried over (see createUserFromOnboarding).
 *
 * Chaturmas config/texts/readings and announcements are copied as-is.
 * The service-account key is read from disk only; never commit it.
 */
import { readFileSync } from 'node:fs'
import { config } from 'dotenv'
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import * as schema from '../db/schema'

config({ path: '.env.local', quiet: true })
const apply = process.argv.includes('--apply')
const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT
if (!keyPath) throw new Error('Set FIREBASE_SERVICE_ACCOUNT to the path of a Firebase service-account JSON key')

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) })
const fs = getFirestore()
const fbAuth = getAuth()

const toDateKey = (v: unknown): string | null => {
  if (v instanceof Timestamp) return v.toDate().toISOString().slice(0, 10)
  if (typeof v === 'string' && /^\d{4}-\d{2}-\d{2}/.test(v)) return v.slice(0, 10)
  return null
}

async function main() {
  // ---- Users (+ their daily logs) ----
  const userDocs = await fs.collection('users').get()
  const legacy: (typeof schema.legacyUsers.$inferInsert)[] = []
  let noEmail = 0
  for (const doc of userDocs.docs) {
    const d = doc.data()
    let email: string | undefined
    try {
      email = (await fbAuth.getUser(doc.id)).email?.toLowerCase()
    } catch {
      /* auth record deleted */
    }
    if (!email) {
      noEmail++
      continue
    }
    const logs = await doc.ref.collection('dailyLog').get()
    legacy.push({
      email,
      firebaseUid: doc.id,
      displayName: d.displayName ?? null,
      kshetra: d.kshetra ?? null,
      wallet: Number(d.wallet) || 0,
      streak: Number(d.streak) || 0,
      isAdmin: d.isAdmin === true,
      isKshetraAdmin: d.isKshetraAdmin === true,
      adminKshetras: Array.isArray(d.adminKshetras) ? d.adminKshetras : null,
      dailyLogs: logs.docs.map((l) => {
        const x = l.data()
        return {
          date: l.id,
          tasks: x.tasks ?? {},
          chaturmasReadings: x.chaturmasReadings ?? {},
          submitted: !!x.submitted,
          pointsAwarded: Number(x.pointsAwarded) || 0,
        }
      }),
    })
  }

  // ---- Chaturmas ----
  const cfgDoc = await fs.collection('chaturmasConfig').doc('current').get()
  const cfg = cfgDoc.exists ? cfgDoc.data()! : null
  const textDocs = await fs.collection('chaturmasTexts').get()
  const texts = textDocs.docs.map((t) => ({ id: t.id, ...(t.data() as Omit<typeof schema.chaturmasTexts.$inferInsert, 'id'>) }))
  const readings: (typeof schema.chaturmasReadings.$inferInsert)[] = []
  for (const t of textDocs.docs) {
    const rs = await t.ref.collection('readings').get()
    for (const r of rs.docs) {
      const x = r.data()
      readings.push({
        textId: t.id,
        day: Number(x.day),
        unitLabel: x.unitLabel,
        original: x.original,
        keyTeaching: x.keyTeaching,
        memorablePassage: x.memorablePassage,
        storyCard: x.storyCard,
      })
    }
  }

  // ---- Announcements ----
  const annDocs = await fs.collection('announcements').get()
  const anns = annDocs.docs.map((a) => {
    const x = a.data()
    return {
      message: String(x.message ?? ''),
      kshetra: x.kshetra ?? null,
      createdAt: x.createdAt instanceof Timestamp ? x.createdAt.toDate() : new Date(),
    }
  })

  console.log('Firestore export summary')
  console.log(`  users with email:      ${legacy.length} (skipped without email: ${noEmail})`)
  console.log(`    admins:              ${legacy.filter((u) => u.isAdmin).length}`)
  console.log(`    kshetra admins:      ${legacy.filter((u) => u.isKshetraAdmin).length}`)
  console.log(`    daily logs:          ${legacy.reduce((n, u) => n + (u.dailyLogs?.length ?? 0), 0)}`)
  console.log(`  chaturmas config:      ${cfg ? 'yes' : 'no'}`)
  console.log(`  chaturmas texts:       ${texts.length}, readings: ${readings.length}`)
  console.log(`  announcements:         ${anns.length}`)

  if (!apply) {
    console.log('\nDry run only. Re-run with --apply to write to Neon.')
    return
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL })
  const db = drizzle({ client: pool, schema })
  await db.transaction(async (tx) => {
    for (const u of legacy) await tx.insert(schema.legacyUsers).values(u).onConflictDoNothing()
    if (cfg) {
      const c = {
        year: Number(cfg.year),
        startDate: toDateKey(cfg.startDate)!,
        endDate: toDateKey(cfg.endDate)!,
        totalDays: Number(cfg.totalDays),
      }
      await tx.insert(schema.chaturmasConfig).values({ id: 'current', ...c }).onConflictDoUpdate({ target: schema.chaturmasConfig.id, set: c })
    }
    for (const t of texts) {
      const row = {
        id: t.id,
        name: t.name,
        nameGu: t.nameGu,
        totalUnits: Number(t.totalUnits),
        order: Number(t.order),
        taskListMatch: t.taskListMatch ?? null,
        gradient: t.gradient,
      }
      await tx.insert(schema.chaturmasTexts).values(row).onConflictDoNothing()
    }
    for (const r of readings) await tx.insert(schema.chaturmasReadings).values(r).onConflictDoNothing()
    for (const a of anns) await tx.insert(schema.announcements).values(a)
  })
  await pool.end()
  console.log('\nImported. Old users are matched to their new accounts when they sign in and finish onboarding.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
