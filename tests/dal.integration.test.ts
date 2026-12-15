/**
 * Runs the real Data Access Layer against Neon, connected as the restricted
 * app role (APP_DATABASE_URL). All rows are created with a unique prefix and
 * removed afterwards (ON DELETE CASCADE).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq, like } from 'drizzle-orm'
import { db, schema } from '@/db'
import { createGun, getFeed, getGun, getProfileCounts, getProfileGuns, listPending, reviewGun, setHidden, togglePraise } from '@/lib/dal/guns'
import { getTracker, setActivity } from '@/lib/dal/tracker'
import { getLeaderboard } from '@/lib/dal/leaderboard'
import { createUserFromOnboarding, getMyStats, getPublicProfile, searchUsers, setRole } from '@/lib/dal/users'
import type { Actor } from '@/lib/policy'
import { activeDateFor } from '@/lib/policy'

const run = `t${Date.now().toString(36)}`
const today = activeDateFor('Asia/Kolkata')
const MAIN = ['morning-aarti', 'evening-aarti', 'mansi-1', 'mansi-2', 'mansi-3', 'vachnamrut-vanchan', 'swamini-vato-vanchan', 'nitya-prerna-shravan', 'chesta', 'pooja']

async function mkUser(name: string, kshetra: string, role: Actor['role'] = 'member', adminKshetras: string[] = []): Promise<Actor> {
  const [u] = await db
    .insert(schema.users)
    .values({ clerkId: `${run}_${name}`, username: `${run}_${name}`.slice(0, 20), displayName: name, kshetra, role, adminKshetras })
    .returning()
  return { id: u.id, role: u.role, kshetra: u.kshetra, adminKshetras: u.adminKshetras }
}

let A: Actor, B: Actor, C: Actor, K2: Actor, K1: Actor, ADMIN: Actor
let gunId: string

beforeAll(async () => {
  A = await mkUser('alice', 'K1')
  B = await mkUser('bob', 'K2')
  C = await mkUser('carol', 'K5')
  K2 = await mkUser('k2adm', 'K5', 'kshetra_admin', ['K2'])
  K1 = await mkUser('k1adm', 'K1', 'kshetra_admin', ['K1'])
  ADMIN = await mkUser('root', 'K1', 'admin')
})

afterAll(async () => {
  await db.delete(schema.activities).where(like(schema.activities.id, `${run}%`))
  await db.delete(schema.legacyUsers).where(like(schema.legacyUsers.email, `${run}%`))
  await db.delete(schema.users).where(like(schema.users.clerkId, `${run}%`))
})

const bobUsername = () => `${run}_bob`.slice(0, 20)

describe('Gun lifecycle', () => {
  it('rejects a Gun about yourself', async () => {
    await expect(createGun(A, { subjectUsername: `${run}_alice`.slice(0, 20), body: 'I am very humble indeed.' })).rejects.toThrow(/someone else/)
  })

  it('creates a pending Gun filed under the subject’s Kshetra', async () => {
    const res = await createGun(A, { subjectUsername: bobUsername(), body: 'Bob stayed back after sabha to stack every chair.' })
    gunId = res.id
    const g = await getGun(A, gunId)
    expect(g?.status).toBe('pending')
    expect(g?.kshetra).toBe('K2')
  })

  it('hides pending Guns from the feed and from strangers', async () => {
    const feed = await getFeed(K1, { sort: 'new', range: 'all', kshetra: null, page: 0 })
    expect(feed.items.some((g) => g.id === gunId)).toBe(false)
    expect(await getGun(K1, gunId)).toBeNull() // K1 admin does not moderate K2
    expect(await getGun(B, gunId)).not.toBeNull() // subject can see it
  })

  it('only lets an admin of that Kshetra approve', async () => {
    await expect(reviewGun(A, gunId, true, null)).rejects.toThrow(/Not authorized/)
    await expect(reviewGun(K1, gunId, true, null)).rejects.toThrow(/Not authorized/)
    expect((await listPending(K1)).some((g) => g.id === gunId)).toBe(false)
    expect((await listPending(K2)).some((g) => g.id === gunId)).toBe(true)
    await reviewGun(K2, gunId, true, null)
    await expect(reviewGun(ADMIN, gunId, false, 'x')).rejects.toThrow(/already reviewed/)
  })

  it('shows approved Guns in the feed and on the subject’s profile', async () => {
    const feed = await getFeed(A, { sort: 'new', range: 'all', kshetra: 'K2', page: 0 })
    expect(feed.items.some((g) => g.id === gunId)).toBe(true)
    const other = await getFeed(A, { sort: 'top', range: 'week', kshetra: 'K3', page: 0 })
    expect(other.items.some((g) => g.id === gunId)).toBe(false)
    const received = await getProfileGuns(A, B.id, 'received')
    expect(received.map((g) => g.id)).toContain(gunId)
  })

  it('counts praise once per user, and can be undone', async () => {
    expect((await togglePraise(A, gunId, true)).praiseCount).toBe(1)
    expect((await togglePraise(A, gunId, true)).praiseCount).toBe(1) // no double praise
    expect((await togglePraise(B, gunId, true)).praiseCount).toBe(2)
    expect((await togglePraise(A, gunId, false)).praiseCount).toBe(1)
    expect((await togglePraise(A, gunId, false)).praiseCount).toBe(1) // no negative drift
    const hot = await getFeed(A, { sort: 'hot', range: 'all', kshetra: null, page: 0 })
    expect(hot.items.find((g) => g.id === gunId)?.praisedByMe).toBe(false)
  })

  it('counts approved Guns and praise on a profile', async () => {
    expect(await getProfileCounts(B.id)).toEqual({ received: 1, praise: 1, written: 0 })
    expect(await getProfileCounts(A.id)).toEqual({ received: 0, praise: 0, written: 1 })
  })

  it('lets only the subject hide a Gun, which removes it from the feed and blocks praise', async () => {
    await expect(setHidden(A, gunId, true)).rejects.toThrow(/Not authorized/)
    await setHidden(B, gunId, true)
    const feed = await getFeed(A, { sort: 'new', range: 'all', kshetra: null, page: 0 })
    expect(feed.items.some((g) => g.id === gunId)).toBe(false)
    expect((await getProfileGuns(A, B.id, 'received')).some((g) => g.id === gunId)).toBe(false)
    expect((await getProfileGuns(B, B.id, 'received')).some((g) => g.id === gunId)).toBe(true) // owner still sees it
    await expect(togglePraise(A, gunId, true)).rejects.toThrow(/not available/)
  })

  it('shows reject reasons only to the people involved', async () => {
    const { id } = await createGun(B, { subjectUsername: `${run}_alice`.slice(0, 20), body: 'Alice always greets newcomers warmly.' })
    await reviewGun(K1, id, false, 'Please add more detail')
    expect((await getGun(A, id))?.rejectReason).toBe('Please add more detail')
    expect(await getGun(K2, id)).toBeNull()
  })
})

describe('Aahanik tracker', () => {
  it('adds and removes points instantly, once per task per day', async () => {
    expect((await setActivity(A, 'morning-aarti', true)).rajipo).toBe(10)
    expect((await setActivity(A, 'morning-aarti', true)).rajipo).toBe(10) // no double count
    expect((await setActivity(A, 'mangla-aarti', true)).todayPoints).toBe(20) // bonus task
    const off = await setActivity(A, 'morning-aarti', false)
    expect(off).toMatchObject({ rajipo: 10, todayPoints: 10 })
    expect((await setActivity(A, 'morning-aarti', false)).rajipo).toBe(10) // no negative drift
    const t = await getTracker(A)
    expect(t.date).toBe(today)
    expect(t.done).toEqual(['mangla-aarti'])
    expect(t.activities.filter((a) => a.kind === 'main')).toHaveLength(10)
    expect(t.activities.filter((a) => a.kind === 'bonus').length).toBeGreaterThanOrEqual(10)
  })

  it('starts a streak with the first main task of the day, and undoes it on untick', async () => {
    expect((await setActivity(B, 'pooja', true)).streak).toBe(1)
    expect((await getTracker(B)).streak).toBe(1)
    expect((await setActivity(B, 'pooja', false)).streak).toBe(0)
    expect((await getTracker(B)).streak).toBe(0)
    for (const id of MAIN.slice(0, 9)) await setActivity(B, id, true)
    const last = await setActivity(B, 'pooja', true)
    expect(last).toMatchObject({ streak: 1, rajipo: 100, todayPoints: 100 })
  })

  it('lets you fill in a forgotten previous day to keep the streak, but no further back', async () => {
    for (const id of MAIN) await setActivity(C, id, true, 'previous')
    const t = await getTracker(C)
    expect(t.previous.done).toHaveLength(10)
    expect(t.previous.points).toBe(100)
    expect(t.streak).toBe(1) // yesterday complete, today not yet started: streak alive
    for (const id of MAIN) await setActivity(C, id, true)
    expect((await getTracker(C)).streak).toBe(2)
    expect((await setActivity(C, 'pooja', false, 'previous')).streak).toBe(2) // 9 of 10 still counts as a logged day
    for (const id of MAIN.slice(0, 9)) await setActivity(C, id, false, 'previous')
    expect((await getTracker(C)).streak).toBe(1) // nothing left on yesterday: the run is broken
  }, 90_000) // 30 sequential round trips to Neon

  it('refuses one-time tasks on the previous day', async () => {
    await db.insert(schema.activities).values({ id: `${run}-once2`, name: 'Event', kind: 'bonus', oneTime: true })
    await expect(setActivity(C, `${run}-once2`, true, 'previous')).rejects.toThrow(/on the day/)
  })

  it('bonus tasks never affect the streak', async () => {
    expect((await setActivity(B, 'bhajan', true)).streak).toBe(1)
  })

  it('allows a one-time task only once, ever', async () => {
    await db.insert(schema.activities).values({ id: `${run}-once`, name: 'Shibir seva', kind: 'bonus', points: 50, oneTime: true })
    expect((await setActivity(A, `${run}-once`, true)).rajipo).toBe(60)
    expect((await setActivity(A, `${run}-once`, true)).rajipo).toBe(60)
    expect((await getTracker(A)).done).toContain(`${run}-once`)
  })

  it('refuses inactive or out-of-window tasks', async () => {
    await db.insert(schema.activities).values([
      { id: `${run}-off`, name: 'Paused', kind: 'bonus', active: false },
      { id: `${run}-old`, name: 'Ended', kind: 'bonus', endDate: '2020-01-01' },
    ])
    await expect(setActivity(A, `${run}-off`, true)).rejects.toThrow(/isn’t available/)
    await expect(setActivity(A, `${run}-old`, true)).rejects.toThrow(/isn’t available/)
    await expect(setActivity(A, 'no-such-task', true)).rejects.toThrow(/isn’t available/)
  })

  it('ranks a Kshetra by Rajipo, and members only see their own Kshetra', async () => {
    const monthStart = `${today.slice(0, 7)}-01`
    const k2 = await getLeaderboard(B, 'K2', monthStart)
    expect(k2.kshetra).toBe('K2')
    expect(k2.monthly.top[0]).toMatchObject({ displayName: 'bob', points: 110, isMe: true, tasks: 11 })
    const sneaky = await getLeaderboard(A, 'K2', monthStart) // A is in K1
    expect(sneaky.kshetra).toBe('K1')
    expect((await getLeaderboard(K2, 'K2', monthStart)).kshetra).toBe('K2') // K2 admin may look
  })

  it('never exposes Rajipo on public profiles', async () => {
    const p = await getPublicProfile(bobUsername())
    expect(p).not.toHaveProperty('rajipo')
    expect(p).not.toHaveProperty('email')
    expect(p?.streak).toBe(1)
  })
})

describe('Users', () => {
  it('search excludes yourself and treats wildcards literally', async () => {
    const res = await searchUsers(A, run)
    expect(res.some((u) => u.id === A.id)).toBe(false)
    expect(res.some((u) => u.id === B.id)).toBe(true)
    expect(await searchUsers(A, '%')).toEqual([])
  })

  it('only app admins can change roles', async () => {
    expect(await setRole(K2, `${run}_alice`.slice(0, 20), 'admin', [])).toEqual({ ok: false, error: 'Not authorized' })
    expect(await setRole(ADMIN, `${run}_alice`.slice(0, 20), 'kshetra_admin', ['K1'])).toEqual({ ok: true })
  })

  it('claims a legacy Firebase account by verified email exactly once', async () => {
    const email = `${run}@example.com`
    await db.insert(schema.legacyUsers).values({
      email,
      firebaseUid: 'fb1',
      wallet: 450,
      streak: 3,
      isKshetraAdmin: true,
      kshetra: 'K4',
      dailyLogs: [{ date: '2026-12-01', activities: { pooja: 10, 'mansi-1': 10, 'deleted-task': 10 } }],
    })
    const r = await createUserFromOnboarding({
      clerkId: `${run}_legacy`,
      verifiedEmail: email,
      avatarUrl: null,
      username: `${run}_leg`.slice(0, 20),
      displayName: 'Legacy',
      kshetra: 'K4',
      timezone: 'Asia/Kolkata',
    })
    expect(r).toEqual({ ok: true })
    const [u] = await db.select().from(schema.users).where(eq(schema.users.clerkId, `${run}_legacy`))
    expect(u.rajipo).toBe(450)
    expect(u.role).toBe('kshetra_admin')
    expect(u.adminKshetras).toEqual(['K4'])
    const [legacy] = await db.select().from(schema.legacyUsers).where(eq(schema.legacyUsers.email, email))
    expect(legacy.claimedBy).toBe(u.id)
    const logs = await db.select().from(schema.activityLogs).where(eq(schema.activityLogs.userId, u.id))
    expect(logs.map((l) => l.activityId).sort()).toEqual(['mansi-1', 'pooja']) // unknown task skipped

    // A second account with the same email does not get the points again.
    await createUserFromOnboarding({
      clerkId: `${run}_legacy2`,
      verifiedEmail: email,
      avatarUrl: null,
      username: `${run}_leg2`.slice(0, 20),
      displayName: 'Legacy 2',
      kshetra: 'K4',
      timezone: 'Asia/Kolkata',
    })
    const [u2] = await db.select().from(schema.users).where(eq(schema.users.clerkId, `${run}_legacy2`))
    expect(u2.rajipo).toBe(0)
    expect(u2.role).toBe('member')
  })

  it('rejects duplicate usernames', async () => {
    const r = await createUserFromOnboarding({
      clerkId: `${run}_dup`,
      verifiedEmail: null,
      avatarUrl: null,
      username: bobUsername(),
      displayName: 'Dup',
      kshetra: 'K1',
      timezone: 'Asia/Kolkata',
    })
    expect(r).toEqual({ ok: false, error: 'That username is taken' })
  })
})
