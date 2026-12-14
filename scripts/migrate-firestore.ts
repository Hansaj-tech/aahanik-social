/**
 * One-time import of the live Aahanik app (Firebase, `master` branch) into Neon.
 *
 *   FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts          # dry run
 *   FIREBASE_SERVICE_ACCOUNT=/path/to/key.json pnpm tsx scripts/migrate-firestore.ts --apply  # write
 *
 * What moves:
 * - config/activities  -> task names and points (same ids as here)
 * - config/app         -> quote, motivations, guru images, weekly Vanchan, task links, badge stages
 * - bonusTasks         -> bonus tasks (recurring, or one-time)
 * - users              -> `legacy_users`, keyed by email. Rajipo, streaks, role and every
 *                         day's ticks carry over when that person signs in with the same
 *                         verified email and finishes onboarding (createUserFromOnboarding).
 * - announcements      -> announcements
 *
 * The service-account key is read from disk only; never commit it.
 */
import { readFileSync } from 'node:fs'
import { config } from 'dotenv'
import { cert, initializeApp } from 'firebase-admin/app'
import { getAuth } from 'firebase-admin/auth'
import { getFirestore, Timestamp } from 'firebase-admin/firestore'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { eq, sql } from 'drizzle-orm'
import * as schema from '../db/schema'

config({ path: '.env.local', quiet: true })
const apply = process.argv.includes('--apply')
const keyPath = process.env.FIREBASE_SERVICE_ACCOUNT
if (!keyPath) throw new Error('Set FIREBASE_SERVICE_ACCOUNT to the path of a Firebase service-account JSON key')

initializeApp({ credential: cert(JSON.parse(readFileSync(keyPath, 'utf8'))) })
const fs = getFirestore()
const fbAuth = getAuth()

const dayOf = (v: unknown): string | null => (v instanceof Timestamp ? v.toDate().toISOString().slice(0, 10) : null)
const isDay = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s)
const bonusId = (firestoreId: string) => `bt-${firestoreId.toLowerCase().replace(/[^a-z0-9]/g, '').slice(0, 30)}`
const https = (s: unknown) => (typeof s === 'string' && s.trim() ? (/^https?:\/\//.test(s) ? s.trim() : `https://${s.trim()}`) : null)

async function main() {
  // ---- Task config ----
  const actDoc = await fs.collection('config').doc('activities').get()
  const actOverrides = (actDoc.data()?.activities ?? {}) as Record<string, { name?: string; points?: number }>
  const appDoc = await fs.collection('config').doc('app').get()
  const app = appDoc.data() ?? {}
  const youtube = (app.activityYoutubeLinks ?? {}) as Record<string, string>

  const bonusDocs = await fs.collection('bonusTasks').get()
  const bonusTasks = bonusDocs.docs.map((d) => {
    const x = d.data()
    return {
      id: bonusId(d.id),
      name: String(x.name ?? 'Bonus task').slice(0, 60),
      group: 'other',
      kind: 'bonus' as const,
      points: Math.max(0, Math.min(1000, Number(x.points) || 10)),
      order: 100 + (Number(x.order) || 0),
      active: x.active !== false,
      oneTime: x.type === 'one-time',
      startDate: isDay(x.startDate) ? x.startDate : null,
      endDate: isDay(x.endDate) ? x.endDate : null,
      link: https(youtube[d.id]),
    }
  })

  // ---- Users (+ every day's ticks) ----
  const userDocs = await fs.collection('users').get()
  const legacy: (typeof schema.legacyUsers.$inferInsert)[] = []
  let noEmail = 0
  let dayCount = 0
  for (const doc of userDocs.docs) {
    const d = doc.data()
    let email = typeof d.email === 'string' && d.email ? d.email.toLowerCase() : undefined
    if (!email) {
      try {
        email = (await fbAuth.getUser(doc.id)).email?.toLowerCase()
      } catch {
        /* auth record deleted */
      }
    }
    if (!email) {
      noEmail++
      continue
    }
    const days = new Map<string, Record<string, number>>()
    const logs = await doc.ref.collection('activityLogs').get()
    for (const l of logs.docs) {
      const date = isDay(l.data().date) ? l.data().date : l.id
      if (!isDay(date)) continue
      const acts = (l.data().activities ?? {}) as Record<string, { done?: boolean; pointsEarned?: number }>
      const ticked: Record<string, number> = {}
      for (const [id, e] of Object.entries(acts)) {
        if (!e?.done) continue
        // Recurring admin bonus tasks were stored under their Firestore id.
        const key = bonusDocs.docs.some((b) => b.id === id) ? bonusId(id) : id
        ticked[key] = Number(e.pointsEarned) || 10
      }
      if (Object.keys(ticked).length) days.set(date, ticked)
    }
    const comps = await doc.ref.collection('bonusTaskCompletions').get()
    for (const c of comps.docs) {
      const x = c.data()
      const date = dayOf(x.completedAt)
      if (!x.done || !date) continue
      days.set(date, { ...(days.get(date) ?? {}), [bonusId(c.id)]: Number(x.pointsEarned) || 10 })
    }
    dayCount += days.size
    legacy.push({
      email,
      firebaseUid: doc.id,
      displayName: d.displayName ?? null,
      kshetra: d.kshetra ?? null,
      wallet: Number(d.rajipo) || 0,
      streak: Number(d.streak) || 0,
      longestStreak: Number(d.longestStreak) || 0,
      lastCompletedDate: isDay(d.lastCompletedDate) ? d.lastCompletedDate : null,
      isAdmin: d.isAdmin === true,
      isKshetraAdmin: d.isKshetraAdmin === true,
      adminKshetras: Array.isArray(d.adminKshetras) ? d.adminKshetras : null,
      dailyLogs: [...days].map(([date, activities]) => ({ date, activities })),
    })
  }

  const annDocs = await fs.collection('announcements').get()

  console.log('Live app export summary')
  console.log(`  users with email:   ${legacy.length} (skipped without email: ${noEmail})`)
  console.log(`    admins:           ${legacy.filter((u) => u.isAdmin).length}`)
  console.log(`    kshetra admins:   ${legacy.filter((u) => u.isKshetraAdmin).length}`)
  console.log(`    days with ticks:  ${dayCount}`)
  console.log(`  task overrides:     ${Object.keys(actOverrides).length}`)
  console.log(`  bonus tasks:        ${bonusTasks.length}`)
  console.log(`  task links:         ${Object.keys(youtube).length}`)
  console.log(`  announcements:      ${annDocs.size}`)

  if (!apply) {
    console.log('\nDry run only. Re-run with --apply to write to Neon.')
    return
  }

  const pool = new Pool({ connectionString: process.env.DATABASE_URL_UNPOOLED ?? process.env.DATABASE_URL })
  const db = drizzle({ client: pool, schema })
  await db.transaction(async (tx) => {
    for (const [id, o] of Object.entries(actOverrides)) {
      const patch: Partial<typeof schema.activities.$inferInsert> = {}
      if (o.name) patch.name = String(o.name).slice(0, 60)
      if (Number.isFinite(o.points)) patch.points = Math.max(0, Math.min(1000, Number(o.points)))
      if (Object.keys(patch).length) await tx.update(schema.activities).set(patch).where(eq(schema.activities.id, id))
    }
    for (const [id, url] of Object.entries(youtube)) {
      const link = https(url)
      if (link) await tx.update(schema.activities).set({ link }).where(eq(schema.activities.id, id))
    }
    for (const b of bonusTasks) await tx.insert(schema.activities).values(b).onConflictDoNothing()

    const v = app.thisWeeksVanchan ?? {}
    await tx
      .insert(schema.appConfig)
      .values({
        id: 'main',
        data: {
          dailyQuote: app.dailyQuote ?? '',
          motivations: Array.isArray(app.motivations) ? app.motivations : [],
          motivationHours: Number(app.motivationDurationHours) || 24,
          guruImages: (Array.isArray(app.guruImages) ? app.guruImages : []).filter((u: unknown) => typeof u === 'string' && /^https:\/\//.test(u)),
          vanchan: { vachnamrut: v.vachnamrut ?? '', vachnamrutLink: https(v.vachnamrutLink) ?? '', swaminiVato: v.swaminiVato ?? '', swaminiVatoLink: https(v.swaminiVatoLink) ?? '' },
          achievementStages: Array.isArray(app.achievementStages) && app.achievementStages.length ? app.achievementStages : [1000, 5000, 10000, 20000, 30000, 40000],
        },
      })
      .onConflictDoUpdate({ target: schema.appConfig.id, set: { data: sql`excluded.data` } })

    for (const u of legacy) await tx.insert(schema.legacyUsers).values(u).onConflictDoNothing()
    for (const a of annDocs.docs) {
      const x = a.data()
      await tx.insert(schema.announcements).values({
        message: String(x.message ?? '').slice(0, 500),
        kshetra: x.kshetra ?? null,
        createdAt: x.createdAt instanceof Timestamp ? x.createdAt.toDate() : new Date(),
      })
    }
  })
  await pool.end()
  console.log('\nImported. People get their history back when they sign in with the same email and finish onboarding.')
}

main().catch((e) => {
  console.error(e)
  process.exit(1)
})
