/**
 * Demo data: people, a month of Aahanik ticks, ગુણ and praise, so the feed and
 * leaderboard have something to show. Safe to re-run: it removes its own rows
 * first. Demo people have a `demo_` Clerk id and can't sign in.
 *
 *   pnpm tsx scripts/seed-demo.ts            # add (or refresh) demo data
 *   pnpm tsx scripts/seed-demo.ts --remove   # take it all out again
 */
import { config } from 'dotenv'
import { Pool } from '@neondatabase/serverless'
import { drizzle } from 'drizzle-orm/neon-serverless'
import { eq, like } from 'drizzle-orm'
import * as schema from '../db/schema'
import { activeDateFor, addDays, streakFromDates } from '../lib/policy'

config({ path: '.env.local', quiet: true })
const url = process.env.APP_DATABASE_URL
if (!url) throw new Error('APP_DATABASE_URL is not set (run `vercel env pull` first)')
const pool = new Pool({ connectionString: url })
const db = drizzle(pool, { schema })
const { users, guns, gunPraises, activityLogs, activities } = schema

// Seeded random numbers, so every run produces the same data.
let seed = 42
const rand = () => ((seed = (seed * 1664525 + 1013904223) % 2 ** 32) / 2 ** 32)
const pick = <T,>(a: readonly T[]) => a[Math.floor(rand() * a.length)]

/** [username, name, kshetra, how diligent (0-1), Rajipo from before this month] */
const PEOPLE = [
  ['harsh_shah', 'Harsh Shah', 'K5', 0.95, 4200],
  ['riya_patel', 'Riya Patel', 'K5', 0.9, 6100],
  ['meera_desai', 'Meera Desai', 'K5', 0.85, 2900],
  ['kunal_mehta', 'Kunal Mehta', 'K5', 0.75, 1800],
  ['nisha_rao', 'Nisha Rao', 'K5', 0.7, 3300],
  ['dev_joshi', 'Dev Joshi', 'K5', 0.6, 900],
  ['parth_bhatt', 'Parth Bhatt', 'K5', 0.5, 1200],
  ['krupa_trivedi', 'Krupa Trivedi', 'K5', 0.4, 400],
  ['yash_modi', 'Yash Modi', 'K1', 0.8, 2500],
  ['ishita_amin', 'Ishita Amin', 'K3', 0.85, 5200],
  ['jay_parekh', 'Jay Parekh', 'K7', 0.65, 1500],
  ['hetal_vyas', 'Hetal Vyas', 'K3', 0.55, 700],
] as const

const BIOS = ['Seva in the kitchen on Sundays.', 'Bal sabha karyakar.', 'Learning Vachnamrut one prakaran at a time.', null, null]

const STORIES = [
  'After sabha everyone left, but {s} stayed back for an hour stacking chairs and sweeping the hall without anyone asking.',
  '{s} has not missed a single morning pooja in forty days, even during exams.',
  'When the parking seva was short of volunteers, {s} stood in the rain for two hours and kept smiling at every car.',
  '{s} quietly paid for an elderly haribhakta’s mandir trip and never mentioned it to anyone.',
  'During the samaiya, {s} looked after the little kids in the back so their parents could do darshan in peace.',
  '{s} memorised the whole Janmangal Namavali and now helps the younger ones learn it every Friday.',
  'I was upset after a bad day and {s} called just to check on me. Small thing, but it meant a lot.',
  '{s} always reaches the mandir 20 minutes early to set up the sound system. No one notices, but sabha starts on time because of it.',
  'At the annakut, {s} spent the whole night arranging prasad and still came for mangla aarti at 5:30.',
  '{s} speaks so gently to everyone, even when people are rude. I want to learn that patience.',
  '{s} read the Vachnamrut aloud for an elderly neighbour whose eyesight is weak, every evening this week.',
  '{s} gave up their seat at the shibir so a first-time visitor could sit near the stage.',
  'When we lost the ball in the cricket match, {s} said "Swami’s wish" and laughed it off. Such a calm nature.',
  '{s} keeps a niyam of no phone after 10 pm and still finishes all five mansi every day.',
  '{s} cleaned the shoe area after the Diwali sabha when everyone else was busy with photos.',
  '{s} cooked thepla for the whole yuvak group before the padyatra at 4 am.',
]

async function remove() {
  // Cascades to their logs, ગુણ (written and received) and praise.
  const res = await db.delete(users).where(like(users.clerkId, 'demo\\_%')).returning({ id: users.id })
  return res.length
}

async function add() {
  const removed = await remove()
  if (removed) console.log(`Removed ${removed} old demo people`)

  const today = activeDateFor('Asia/Kolkata')
  const acts = await db.select().from(activities).where(eq(activities.active, true))
  const main = acts.filter((a) => a.kind === 'main' && !a.oneTime)
  const bonus = acts.filter((a) => a.kind === 'bonus' && !a.oneTime)
  const me = (await db.select().from(users).where(like(users.clerkId, 'user\\_%')))[0] ?? null

  const people = await db
    .insert(users)
    .values(
      PEOPLE.map(([username, displayName, kshetra]) => ({
        clerkId: `demo_${username}`,
        username,
        displayName,
        kshetra,
        bio: pick(BIOS),
      })),
    )
    .returning()

  // 35 days of ticks; diligent people tick more, and recent days are fuller.
  let logs = 0
  for (const [i, u] of people.entries()) {
    const [, , , diligence, earlier] = PEOPLE[i]
    const rows: (typeof activityLogs.$inferInsert)[] = []
    const fullDays: string[] = []
    for (let d = 34; d >= 0; d--) {
      const date = addDays(today, -d)
      const fullDay = rand() < diligence
      const doneMain = fullDay ? main : main.filter(() => rand() < diligence * 0.6)
      if (fullDay && doneMain.length) fullDays.push(date)
      const doneBonus = bonus.filter(() => rand() < diligence * 0.35)
      for (const a of [...doneMain, ...doneBonus]) rows.push({ userId: u.id, date, activityId: a.id, points: a.points })
    }
    if (rows.length) await db.insert(activityLogs).values(rows)
    logs += rows.length
    const points = rows.reduce((s, r) => s + r.points, 0)
    const streak = streakFromDates(fullDays, today)
    await db
      .update(users)
      .set({
        rajipo: points + earlier,
        streak,
        longestStreak: Math.max(streak, Math.round(diligence * 30)),
        lastSubmittedDate: fullDays.at(-1) ?? null,
      })
      .where(eq(users.id, u.id))
  }

  // ગુણ: mostly within a Kshetra, a few about you, two waiting for approval.
  const subjects = [...people, ...(me ? [me, me, me] : [])]
  const rows: (typeof guns.$inferInsert)[] = STORIES.map((story, i) => {
    const subject = subjects[(i * 7) % subjects.length]
    const authorPool = people.filter((p) => p.id !== subject.id && (p.kshetra === subject.kshetra || rand() < 0.3))
    const author = pick(authorPool.length ? authorPool : people.filter((p) => p.id !== subject.id))
    const hoursAgo = Math.round(i * 14 + rand() * 10)
    const at = new Date(Date.now() - hoursAgo * 3600_000)
    const pending = i === 3 || i === 12
    return {
      authorId: author.id,
      subjectId: subject.id,
      body: story.replace('{s}', subject.displayName.split(' ')[0]),
      kshetra: subject.kshetra,
      status: pending ? 'pending' : 'approved',
      createdAt: at,
      approvedAt: pending ? null : new Date(at.getTime() + 30 * 60_000),
    }
  })
  const inserted = await db.insert(guns).values(rows).returning()

  let praise = 0
  for (const g of inserted.filter((g) => g.status === 'approved')) {
    const fans = people.filter((p) => p.id !== g.authorId && rand() < 0.55)
    if (fans.length) await db.insert(gunPraises).values(fans.map((p) => ({ gunId: g.id, userId: p.id })))
    await db.update(guns).set({ praiseCount: fans.length }).where(eq(guns.id, g.id))
    praise += fans.length
  }

  console.log(`Added ${people.length} people, ${logs} ticks, ${inserted.length} ગુણ (${inserted.filter((g) => g.status === 'pending').length} pending), ${praise} praise`)
  if (me) console.log(`${inserted.filter((g) => g.subjectId === me.id).length} ગુણ are about @${me.username}`)
}

async function main() {
  try {
    if (process.argv.includes('--remove')) console.log(`Removed ${await remove()} demo people and everything they made`)
    else await add()
  } finally {
    await pool.end()
  }
}
main()
