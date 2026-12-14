/**
 * Runs the real Data Access Layer against Neon, connected as the restricted
 * app role (APP_DATABASE_URL). All rows are created with a unique prefix and
 * removed afterwards (ON DELETE CASCADE).
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { eq, like } from 'drizzle-orm'
import { db, schema } from '@/db'
import { createGun, getFeed, getGun, getProfileCounts, getProfileGuns, listPending, reviewGun, setHidden, togglePraise } from '@/lib/dal/guns'
import { getLog, setTask, submitDay } from '@/lib/dal/daily'
import { createUserFromOnboarding, getMyStats, getPublicProfile, searchUsers, setRole } from '@/lib/dal/users'
import type { Actor } from '@/lib/policy'
import { TASK_NAMES } from '@/lib/constants'

const run = `t${Date.now().toString(36)}`
const today = new Date().toISOString().slice(0, 10)

async function mkUser(name: string, kshetra: string, role: Actor['role'] = 'member', adminKshetras: string[] = []): Promise<Actor> {
  const [u] = await db
    .insert(schema.users)
    .values({ clerkId: `${run}_${name}`, username: `${run}_${name}`.slice(0, 20), displayName: name, kshetra, role, adminKshetras })
    .returning()
  return { id: u.id, role: u.role, kshetra: u.kshetra, adminKshetras: u.adminKshetras }
}

let A: Actor, B: Actor, K2: Actor, K1: Actor, ADMIN: Actor
let gunId: string

beforeAll(async () => {
  A = await mkUser('alice', 'K1')
  B = await mkUser('bob', 'K2')
  K2 = await mkUser('k2adm', 'K5', 'kshetra_admin', ['K2'])
  K1 = await mkUser('k1adm', 'K1', 'kshetra_admin', ['K1'])
  ADMIN = await mkUser('root', 'K1', 'admin')
})

afterAll(async () => {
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

describe('Daily Aahanik', () => {
  it('scores on the server and locks the day', async () => {
    await setTask(A, today, 'Morning Aarti', true)
    await setTask(A, today, 'Pooja', true)
    await expect(setTask(A, today, 'Fake task', true)).rejects.toThrow(/Unknown task/)
    await expect(setTask(A, '2020-01-01', 'Pooja', true)).rejects.toThrow(/not today/)
    const res = await submitDay(A, today)
    expect(res).toEqual({ points: 20, streak: 0 })
    await expect(submitDay(A, today)).rejects.toThrow(/Already submitted/)
    await setTask(A, today, 'Chesta', true) // ignored after submit
    expect((await getLog(A, today))?.tasks['Chesta']).toBeUndefined()
    expect((await getMyStats(A)).rajipo).toBe(20)
  })

  it('gives a streak for a full day', async () => {
    for (const t of TASK_NAMES) await setTask(B, today, t, true)
    expect(await submitDay(B, today)).toEqual({ points: 100, streak: 1 })
  })

  it('never exposes Rajipo publicly', async () => {
    const p = await getPublicProfile(bobUsername())
    expect(p).not.toBeNull()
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
      dailyLogs: [{ date: '2026-12-01', tasks: { Pooja: true }, submitted: true, pointsAwarded: 10 }],
    })
    const r = await createUserFromOnboarding({
      clerkId: `${run}_legacy`,
      verifiedEmail: email,
      avatarUrl: null,
      username: `${run}_leg`.slice(0, 20),
      displayName: 'Legacy',
      kshetra: 'K4',
    })
    expect(r).toEqual({ ok: true })
    const [u] = await db.select().from(schema.users).where(eq(schema.users.clerkId, `${run}_legacy`))
    expect(u.rajipo).toBe(450)
    expect(u.role).toBe('kshetra_admin')
    expect(u.adminKshetras).toEqual(['K4'])
    const [legacy] = await db.select().from(schema.legacyUsers).where(eq(schema.legacyUsers.email, email))
    expect(legacy.claimedBy).toBe(u.id)

    // A second account with the same email does not get the points again.
    await createUserFromOnboarding({
      clerkId: `${run}_legacy2`,
      verifiedEmail: email,
      avatarUrl: null,
      username: `${run}_leg2`.slice(0, 20),
      displayName: 'Legacy 2',
      kshetra: 'K4',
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
    })
    expect(r).toEqual({ ok: false, error: 'That username is taken' })
  })
})
