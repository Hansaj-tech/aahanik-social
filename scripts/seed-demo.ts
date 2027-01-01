/**
 * Demo data: people, a month of Aahanik ticks, ગુણ and praise, so the feed and
 * leaderboard have something to show. Safe to re-run: it removes its own docs
 * first. Demo people use a `demo_<username>` doc id and can't sign in.
 *
 *   pnpm tsx scripts/seed-demo.ts            # add (or refresh) demo data
 *   pnpm tsx scripts/seed-demo.ts --remove   # take it all out again
 */
import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { adminDb } from './admin'
import type { ActivityDoc, ActivityLogDoc, GunDoc, GunPraiseDoc, UserDoc } from '../db/types'
import { activeDateFor, addDays, streakFromDates } from '../lib/policy'
import { monthKey, weekKey } from '../lib/rajipo-period'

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

const WOMEN: string[] = ['riya_patel', 'meera_desai', 'nisha_rao', 'krupa_trivedi', 'ishita_amin', 'hetal_vyas']

const BIOS = ['Seva in the kitchen on Sundays.', 'Bal sabha karyakar.', 'Learning Vachnamrut one prakaran at a time.', null, null]

const STORIES = [
  'After sabha everyone left, but {s} stayed back for an hour stacking chairs and sweeping the hall without anyone asking.',
  '{s} has not missed a single morning pooja in forty days, even during exams.',
  'When the parking seva was short of volunteers, {s} stood in the rain for two hours and kept smiling at every car.',
  '{s} quietly paid for an elderly haribhakta’s mandir trip and never mentioned it to anyone.',
  'During the samaiya, {s} looked after the little kids in the back so their parents could do darshan in peace.',
  '{s} memorised the whole Janmangal Namavali and now helps the younger ones learn it every Friday.',
  '{s} always reaches the mandir 20 minutes early to set up the sound system. No one notices, but sabha starts on time because of it.',
  'At the annakut, {s} spent the whole night arranging prasad and still came for mangla aarti at 5:30.',
  '{s} speaks so gently to everyone, even when people are rude. Such patience to learn from.',
  '{s} read the Vachnamrut aloud for an elderly neighbour whose eyesight is weak, every evening this week.',
  '{s} gave up their seat at the shibir so a first-time visitor could sit near the stage.',
  '{s} keeps a niyam of no phone after 10 pm and still finishes all five mansi every day.',
  '{s} cleaned the shoe area after the Diwali sabha when everyone else was busy with photos.',
  '{s} cooked thepla for the whole yuvak group before the padyatra at 4 am.',
]

const db = () => adminDb()
const now = () => new Date().toISOString()

/** Deletes a user doc, its subcollections, its username reservation, and any guns/praise involving it. */
async function deleteUserAndRelated(uid: string, username: string) {
  const userRef = db().collection('users').doc(uid)
  for (const sub of ['activityLogs', 'perfectDays', 'bonusTaskCompletions', 'reminders', 'summary']) {
    const snap = await userRef.collection(sub).get()
    await Promise.all(snap.docs.map((d) => d.ref.delete()))
  }
  const [asAuthor, asSubject] = await Promise.all([
    db().collection('guns').where('authorId', '==', uid).get(),
    db().collection('guns').where('subjectId', '==', uid).get(),
  ])
  for (const gunDoc of [...asAuthor.docs, ...asSubject.docs]) {
    const praises = await gunDoc.ref.collection('praises').get()
    await Promise.all(praises.docs.map((p) => p.ref.delete()))
    await gunDoc.ref.delete()
  }
  await db().collection('usernames').doc(username.toLowerCase()).delete()
  await userRef.delete()
}

async function remove(): Promise<number> {
  const snap = await db().collection('users').where('__name__', '>=', 'demo_').where('__name__', '<', 'demo_').get()
  await Promise.all(snap.docs.map((d) => deleteUserAndRelated(d.id, (d.data() as UserDoc).username)))
  return snap.size
}

/** Longest run of consecutive dates in a (possibly unsorted) list of 'YYYY-MM-DD' keys. */
function longestRun(dates: string[]): number {
  const sorted = [...dates].sort()
  let best = 0
  let run = 0
  let prev: string | null = null
  for (const d of sorted) {
    run = prev && addDays(prev, 1) === d ? run + 1 : 1
    best = Math.max(best, run)
    prev = d
  }
  return best
}

async function add() {
  const removed = await remove()
  if (removed) console.log(`Removed ${removed} old demo people`)

  const today = activeDateFor('Asia/Kolkata')
  const actsSnap = await db().collection('activities').where('active', '==', true).get()
  const acts = actsSnap.docs.map((d) => d.data() as ActivityDoc)
  const main = acts.filter((a) => a.kind === 'main' && !a.oneTime)
  const bonus = acts.filter((a) => a.kind === 'bonus' && !a.oneTime)

  const uids = PEOPLE.map(([username]) => `demo_${username}`)
  const createdAt = now()
  const users: UserDoc[] = []

  for (const [i, [username, displayName, kshetra, diligence, earlier]] of PEOPLE.entries()) {
    const uid = uids[i]
    const userRef = db().collection('users').doc(uid)
    const loggedDays: string[] = []
    const perfectDates: string[] = []
    let totalEarned = 0
    let monthPoints = 0
    let weekPoints = 0

    for (let d = 34; d >= 0; d--) {
      const date = addDays(today, -d)
      const fullDay = rand() < diligence
      const doneMain = fullDay ? main : main.filter(() => rand() < diligence * 0.6)
      const doneBonus = bonus.filter(() => rand() < diligence * 0.35)
      const ticked = [...doneMain, ...doneBonus]
      if (!ticked.length) continue

      loggedDays.push(date)
      const activities: ActivityLogDoc['activities'] = {}
      let totalPoints = 0
      for (const a of ticked) {
        activities[a.id] = { points: a.points, createdAt }
        totalPoints += a.points
      }
      await userRef.collection('activityLogs').doc(date).set({ date, kshetra, activities, totalPoints })
      totalEarned += totalPoints
      if (monthKey(date) === monthKey(today)) monthPoints += totalPoints
      if (weekKey(date) === weekKey(today)) weekPoints += totalPoints
      if (main.length > 0 && doneMain.length === main.length) {
        await userRef.collection('perfectDays').doc(date).set({ date, createdAt })
        perfectDates.push(date)
      }
    }

    const streak = streakFromDates(loggedDays, today)
    const isThisMonth = (d: string) => monthKey(d) === monthKey(today)
    const user: UserDoc = {
      uid,
      email: null,
      username,
      usernameLower: username.toLowerCase(),
      displayName,
      displayNameLower: displayName.toLowerCase(),
      avatarUrl: null,
      bio: pick(BIOS),
      kshetra,
      kshetraChangedAt: null,
      role: 'member',
      adminKshetras: [],
      streak,
      rajipo: earlier + totalEarned,
      monthlyRajipo: monthPoints,
      monthlyRajipoMonth: monthKey(today),
      weeklyRajipo: weekPoints,
      weeklyRajipoWeek: weekKey(today),
      daysLoggedCount: loggedDays.length,
      monthlyDaysLoggedCount: loggedDays.filter(isThisMonth).length,
      perfectDaysCount: perfectDates.length,
      monthlyPerfectDaysCount: perfectDates.filter(isThisMonth).length,
      longestStreak: Math.max(streak, longestRun(loggedDays)),
      lastSubmittedDate: loggedDays.at(-1) ?? null,
      timezone: 'Asia/Kolkata',
      birthDate: null,
      birthMonthDay: null,
      gender: WOMEN.includes(username) ? 'female' : 'male',
      sawLogsNotice: true,
      fcmTokens: [],
      createdAt,
    }
    await userRef.set(user)
    await db().collection('usernames').doc(user.usernameLower).set({ uid })
    users.push(user)
  }
  console.log(`Wrote ${users.length} people with activity logs`)

  // A handful of guns, each about one person, written by another, with a few praises.
  let gunCount = 0
  let praiseCount = 0
  for (const [i, subject] of users.entries()) {
    if (rand() < 0.2) continue // not everyone has one
    const authors = users.filter((_, j) => j !== i)
    const author = pick(authors)
    const gunRef = db().collection('guns').doc()
    const createdAtGun = now()
    const praisers = authors.filter((u) => u.uid !== author.uid && rand() < 0.5)

    const gun: GunDoc = {
      id: gunRef.id,
      authorId: author.uid,
      subjectId: subject.uid,
      body: pick(STORIES).replace('{s}', subject.displayName),
      kshetra: subject.kshetra,
      status: 'approved',
      praiseCount: praisers.length,
      aiAssisted: false,
      createdAt: createdAtGun,
      approvedAt: createdAtGun,
      reviewedBy: null,
      rejectReason: null,
    }
    await gunRef.set(gun)
    for (const p of praisers) {
      const praise: GunPraiseDoc = { createdAt: now() }
      await gunRef.collection('praises').doc(p.uid).set(praise)
    }
    gunCount++
    praiseCount += praisers.length
  }
  console.log(`Wrote ${gunCount} guns with ${praiseCount} praises`)
}

async function main() {
  if (process.argv.includes('--remove')) {
    console.log(`Removed ${await remove()} demo people and everything they made`)
  } else {
    await add()
  }
}
main()
