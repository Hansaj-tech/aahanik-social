/**
 * Runs the real Data Access Layer against the Firebase Emulator Suite
 * (Firestore + Auth). All docs are created with a unique prefix and removed
 * afterwards. Start the emulators first: `firebase emulators:start`.
 */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminDb, COL, SUBCOL, type ActivityDoc, type UserDoc } from '@/db'
import { createGun, editGun, getFeed, getGun, getMemberGuns, getProfileCounts, getProfileGuns, listPending, reviewGun, setHidden, togglePraise } from '@/lib/dal/guns'
import { forgetSettings, getFreshConfig, saveConfig, updateBonusCategories, updateGunHashtags } from '@/lib/dal/config'
import { getTracker, setActivity } from '@/lib/dal/tracker'
import { getMemberBreakdown, getMemberLogs, getReportRows, listMembers } from '@/lib/dal/admin-logs'
import { exportMyData } from '@/lib/dal/export-data'
import { getLeaderboard } from '@/lib/dal/leaderboard'
import { createUserFromOnboarding, getMyStats, getPublicProfile, searchUsers, setMissingDetails, setRole, updateProfile } from '@/lib/dal/users'
import { GUN_POST_POINTS } from '@/lib/constants'
import { usernameFor } from '@/lib/format'
import type { Actor } from '@/lib/policy'
import { activeDateFor } from '@/lib/policy'

const run = `t${Date.now().toString(36)}`
const today = activeDateFor('Asia/Kolkata')
const MAIN = ['morning-aarti', 'evening-aarti', 'mansi-1', 'mansi-2', 'mansi-3', 'vachnamrut-vanchan', 'swamini-vato-vanchan', 'nitya-prerna-shravan', 'chesta', 'pooja']
const EXTRA_ACTIVITY_IDS = ['mangla-aarti', 'bhajan']

async function mkActivity(id: string, overrides: Partial<ActivityDoc> = {}): Promise<void> {
  const doc: ActivityDoc = {
    id,
    name: overrides.name ?? id,
    group: 'demo',
    kind: overrides.kind ?? 'main',
    points: overrides.points ?? 10,
    order: overrides.order ?? 0,
    active: overrides.active ?? true,
    oneTime: overrides.oneTime ?? false,
    startDate: overrides.startDate ?? null,
    endDate: overrides.endDate ?? null,
    link: overrides.link ?? null,
    createdAt: new Date().toISOString(),
  }
  await adminDb().collection(COL.activities).doc(id).set(doc)
  forgetSettings()
}

async function mkUser(name: string, kshetra: string, role: Actor['role'] = 'member', adminKshetras: string[] = []): Promise<Actor> {
  const uid = `${run}_${name}`
  const username = uid.slice(0, 20)
  const doc: UserDoc = {
    uid,
    email: null,
    username,
    usernameLower: username.toLowerCase(),
    displayName: name,
    displayNameLower: name.toLowerCase(),
    avatarUrl: null,
    bio: null,
    kshetra,
    kshetraChangedAt: null,
    role,
    adminKshetras,
    streak: 0,
    rajipo: 0,
    monthlyRajipo: 0,
    monthlyRajipoMonth: today.slice(0, 7),
    weeklyRajipo: 0,
    weeklyRajipoWeek: today,
    daysLoggedCount: 0,
    monthlyDaysLoggedCount: 0,
    perfectDaysCount: 0,
    monthlyPerfectDaysCount: 0,
    longestStreak: 0,
    lastSubmittedDate: null,
    timezone: 'Asia/Kolkata',
    birthDate: null,
    birthMonthDay: null,
    sawLogsNotice: true,
    fcmTokens: [],
    createdAt: new Date().toISOString(),
  }
  await adminDb().collection(COL.users).doc(uid).set(doc)
  await adminDb().collection(COL.usernames).doc(doc.usernameLower).set({ uid })
  return { id: uid, role, kshetra, adminKshetras }
}

let A: Actor, B: Actor, C: Actor, K2: Actor, K1: Actor, ADMIN: Actor
let gunId: string

beforeAll(async () => {
  for (const [i, id] of MAIN.entries()) await mkActivity(id, { kind: 'main', order: i })
  for (const id of EXTRA_ACTIVITY_IDS) await mkActivity(id, { kind: 'bonus' })

  A = await mkUser('alice', 'K1')
  B = await mkUser('bob', 'K2')
  C = await mkUser('carol', 'K5')
  K2 = await mkUser('k2adm', 'K5', 'kshetra_admin', ['K2'])
  K1 = await mkUser('k1adm', 'K1', 'kshetra_admin', ['K1'])
  ADMIN = await mkUser('root', 'K1', 'admin')
})

afterAll(async () => {
  const actsSnap = await adminDb().collection(COL.activities).get()
  await Promise.all(
    actsSnap.docs.filter((d) => MAIN.includes(d.id) || EXTRA_ACTIVITY_IDS.includes(d.id) || d.id.startsWith(run)).map((d) => d.ref.delete()),
  )

  const usersSnap = await adminDb().collection(COL.users).where('__name__', '>=', run).where('__name__', '<', `${run}`).get()
  for (const userDoc of usersSnap.docs) {
    for (const sub of [SUBCOL.activityLogs, SUBCOL.perfectDays, SUBCOL.bonusTaskCompletions]) {
      const subSnap = await userDoc.ref.collection(sub).get()
      await Promise.all(subSnap.docs.map((d) => d.ref.delete()))
    }
    await adminDb().collection(COL.usernames).doc((userDoc.data() as UserDoc).usernameLower).delete()
    await userDoc.ref.delete()
  }

  const uids = usersSnap.docs.map((d) => d.id)
  const [byAuthor, bySubject] = await Promise.all([
    Promise.all(uids.map((uid) => adminDb().collection(COL.guns).where('authorId', '==', uid).get())),
    Promise.all(uids.map((uid) => adminDb().collection(COL.guns).where('subjectId', '==', uid).get())),
  ])
  for (const gunDoc of [...byAuthor.flatMap((s) => s.docs), ...bySubject.flatMap((s) => s.docs)]) {
    const praises = await gunDoc.ref.collection(SUBCOL.praises).get()
    await Promise.all(praises.docs.map((p) => p.ref.delete()))
    await gunDoc.ref.delete()
  }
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
    // Nor from the person it is about, anywhere they could come across it.
    expect(await getGun(B, gunId)).toBeNull()
    expect((await getProfileGuns(B, B.id, 'received')).some((g) => g.id === gunId)).toBe(false)
    expect((await exportMyData(B)).gunsReceived.some((g) => g.id === gunId)).toBe(false)
    expect((await getProfileGuns(A, A.id, 'written')).some((g) => g.id === gunId)).toBe(true) // the writer still has it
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

  it('shows reject reasons only to the writer and moderators', async () => {
    const { id } = await createGun(B, { subjectUsername: `${run}_alice`.slice(0, 20), body: 'Alice always greets newcomers warmly.' })
    await reviewGun(K1, id, false, 'Please add more detail')
    expect((await getGun(B, id))?.rejectReason).toBe('Please add more detail')
    expect(await getGun(K2, id)).toBeNull()
    expect(await getGun(A, id)).toBeNull() // Alice is not told that one about her was turned down
    expect((await getProfileGuns(A, A.id, 'received')).some((g) => g.id === id)).toBe(false)
  })

  it('keeps a pending Gun about an admin away from that admin, in every admin list', async () => {
    const { id } = await createGun(A, { subjectUsername: `${run}_k2adm`.slice(0, 20), body: 'Quietly drives everyone home after sabha.' })
    await adminDb().collection(COL.guns).doc(id).update({ kshetra: 'K2' }) // a Kshetra they look after
    expect(await getGun(K2, id)).toBeNull()
    expect((await listPending(K2)).some((g) => g.id === id)).toBe(false)
    expect((await listPending(ADMIN)).some((g) => g.id === id)).toBe(true)
    await adminDb().collection(COL.users).doc(A.id).update({ kshetra: 'K2' })
    expect((await getMemberGuns(K2, `${run}_alice`.slice(0, 20), 'written')).some((g) => g.id === id)).toBe(false)
    await adminDb().collection(COL.users).doc(A.id).update({ kshetra: 'K1' })
  })

  it('shows an admin of many Kshetras the pending ones from all of them', async () => {
    const wide = await mkUser('wide', 'K5', 'kshetra_admin', [...Array.from({ length: 18 }, (_, i) => `Z${i}`), 'K2'])
    const { id } = await createGun(A, { subjectUsername: bobUsername(), body: 'Bob remembers every child by name.' })
    expect((await listPending(wide)).some((g) => g.id === id)).toBe(true)
    await adminDb().collection(COL.guns).doc(id).delete()
  })
})

describe('Who can do what', () => {
  const alice = () => `${run}_alice`.slice(0, 20)

  it('sends a Gun back with what to change, and takes it again once edited', async () => {
    const mod = await mkUser('mod', 'K5', 'kshetra_admin', ['K2'])
    const { id } = await createGun(A, { subjectUsername: bobUsername(), body: 'Bob is always good at everything.' })
    expect((await listPending(mod)).some((g) => g.id === id)).toBe(true)
    await expect(reviewGun(mod, id, false, null)).rejects.toThrow(/what the writer should change/)
    await reviewGun(mod, id, false, 'Tell us one thing Bob did')
    expect(await getGun(A, id)).toMatchObject({ status: 'rejected', rejectReason: 'Tell us one thing Bob did' })
    expect((await listPending(mod)).some((g) => g.id === id)).toBe(false)

    expect(await editGun(A, id, 'Bob drove three elders home in the rain.')).toBe('pending')
    expect(await getGun(mod, id)).toMatchObject({ status: 'pending', rejectReason: null, editedAt: null })
    expect((await listPending(mod)).some((g) => g.id === id)).toBe(true)
    await reviewGun(mod, id, true, null)
    expect((await getGun(B, id))?.status).toBe('approved')
    await adminDb().collection(COL.guns).doc(id).delete()
  })

  it('gives Kshetra admins a report on their Kshetras only, and super admins all of them', async () => {
    const mine = (rows: { username: string }[]) => rows.map((r) => r.username).filter((u) => u.startsWith(run.slice(0, 20)))
    const k2 = (await getReportRows(K2)).rows
    expect(new Set(k2.map((r) => r.kshetra))).toEqual(new Set(['K2']))
    expect(mine(k2)).toContain(bobUsername())
    const all = mine((await getReportRows(ADMIN)).rows)
    expect(all).toEqual(expect.arrayContaining([bobUsername(), alice()]))
    expect((await getReportRows(B)).rows).toEqual([])
  })

  it('leaves last month’s totals out of this month’s report', async () => {
    const old = await mkUser('oldmonth', 'K2')
    await adminDb().collection(COL.users).doc(old.id).update({ rajipo: 900, monthlyRajipo: 300, monthlyRajipoMonth: '2020-01' })
    expect((await getReportRows(K2)).rows.find((r) => r.displayName === 'oldmonth')).toMatchObject({ rajipo: 900, month: { rajipo: 0, days: 0, superDays: 0 } })
    await adminDb().collection(COL.users).doc(old.id).delete()
  })
})

describe('App settings', () => {
  it('keeps the bonus categories and ગુણ hashtags when the home screen is saved', async () => {
    const ref = adminDb().collection(COL.config).doc('app')
    const original = (await ref.get()).data()
    try {
      await updateBonusCategories(ADMIN, ['Seva', 'Reading'])
      await updateGunHashtags(ADMIN, ['#humble', '#helpful'])
      await saveConfig(ADMIN, { dailyQuote: 'A new quote', perfectDayBonus: 25 })
      expect(await getFreshConfig()).toMatchObject({
        dailyQuote: 'A new quote',
        perfectDayBonus: 25,
        bonusCategories: ['Seva', 'Reading'],
        gunHashtags: ['#humble', '#helpful'],
      })
    } finally {
      if (original) await ref.set(original)
      else await ref.delete()
      forgetSettings()
    }
  })
})

describe('Aahanik tracker', () => {
  /** What Alice has already earned from her two approved ગુણ. */
  const POSTS = 2 * GUN_POST_POINTS

  it('adds and removes points instantly, once per task per day', async () => {
    expect((await setActivity(A, 'morning-aarti', true)).rajipo).toBe(POSTS + 10)
    expect((await setActivity(A, 'morning-aarti', true)).rajipo).toBe(POSTS + 10) // no double count
    expect((await setActivity(A, 'mangla-aarti', true)).todayPoints).toBe(20) // bonus task
    const off = await setActivity(A, 'morning-aarti', false)
    expect(off).toMatchObject({ rajipo: POSTS + 10, todayPoints: 10 })
    expect((await setActivity(A, 'morning-aarti', false)).rajipo).toBe(POSTS + 10) // no negative drift
    const t = await getTracker(A)
    expect(t.date).toBe(today)
    expect(t.done).toEqual(['mangla-aarti'])
    expect(t.activities.filter((a) => a.kind === 'main')).toHaveLength(10)
    expect(t.activities.filter((a) => a.kind === 'bonus').length).toBeGreaterThanOrEqual(1)
  })

  it('starts a streak with the first task of the day, and undoes it on untick', async () => {
    expect((await setActivity(B, 'pooja', true)).streak).toBe(1)
    expect((await getTracker(B)).streak).toBe(1)
    expect((await setActivity(B, 'pooja', false)).streak).toBe(0)
    expect((await getTracker(B)).streak).toBe(0)
    for (const id of MAIN.slice(0, 9)) await setActivity(B, id, true)
    const last = await setActivity(B, 'pooja', true)
    expect(last).toMatchObject({ streak: 1, rajipo: 121, todayPoints: 120 }) // with the 100% bonus; 1 from praising earlier
  })

  it('lets you fill in a forgotten day from yesterday to keep the streak', async () => {
    for (const id of MAIN) await setActivity(C, id, true, 'previous')
    const t = await getTracker(C)
    expect(t.pastDays[0].done).toHaveLength(10)
    expect(t.pastDays[0].points).toBe(120)
    expect(t.streak).toBe(1) // yesterday complete, today not yet started: streak alive
    for (const id of MAIN) await setActivity(C, id, true)
    expect((await getTracker(C)).streak).toBe(2)
    expect((await setActivity(C, 'pooja', false, 'previous')).streak).toBe(2) // 9 of 10 still counts as a logged day
    for (const id of MAIN.slice(0, 9)) await setActivity(C, id, false, 'previous')
    expect((await getTracker(C)).streak).toBe(1) // nothing left on yesterday: the run is broken
  }, 90_000) // 29 sequential round trips to the emulator

  it('refuses one-time tasks on a past day', async () => {
    await mkActivity(`${run}-once2`, { kind: 'bonus', name: 'Event', oneTime: true })
    await expect(setActivity(C, `${run}-once2`, true, 'previous')).rejects.toThrow(/only be ticked on the day/)
  })

  it('a bonus task alone keeps the streak too', async () => {
    expect((await setActivity(K1, 'bhajan', true)).streak).toBe(1)
    expect((await setActivity(B, 'bhajan', true)).streak).toBe(1) // never counts a day twice
  })

  it('allows a one-time task only once, ever', async () => {
    await mkActivity(`${run}-once`, { kind: 'bonus', name: 'Shibir seva', points: 50, oneTime: true })
    expect((await setActivity(A, `${run}-once`, true)).rajipo).toBe(POSTS + 60)
    expect((await setActivity(A, `${run}-once`, true)).rajipo).toBe(POSTS + 60)
    expect((await getTracker(A)).done).toContain(`${run}-once`)
  })

  it('refuses inactive or out-of-window tasks', async () => {
    await mkActivity(`${run}-off`, { kind: 'bonus', name: 'Paused', active: false })
    await mkActivity(`${run}-old`, { kind: 'bonus', name: 'Ended', endDate: '2020-01-01' })
    await expect(setActivity(A, `${run}-off`, true)).rejects.toThrow(/available today/)
    await expect(setActivity(A, `${run}-old`, true)).rejects.toThrow(/available today/)
    await expect(setActivity(A, 'no-such-task', true)).rejects.toThrow(/available today/)
  })

  it('ranks a Kshetra by Rajipo, and members only see their own Kshetra', async () => {
    const monthStart = `${today.slice(0, 7)}-01`
    const k2 = await getLeaderboard(B, 'K2', monthStart)
    expect(k2.kshetra).toBe('K2')
    expect(k2.monthly.top[0]).toMatchObject({ displayName: 'bob', points: 131, isMe: true, tasks: 1 })
    const sneaky = await getLeaderboard(A, 'K2', monthStart) // A is in K1
    expect(sneaky.kshetra).toBe('K1')
    expect((await getLeaderboard(K2, 'K2', monthStart)).kshetra).toBe('K2') // K2 admin may look
  })

  it('ranks by Rajipo alone, gained this month or in a lifetime', async () => {
    const [full, more] = await Promise.all([mkUser('fulldays', 'K9'), mkUser('morerajipo', 'K9')])
    const month = today.slice(0, 7)
    await adminDb().collection(COL.users).doc(full.id).update({ rajipo: 9000, perfectDaysCount: 50, monthlyPerfectDaysCount: 20, monthlyRajipo: 100, monthlyRajipoMonth: month })
    await adminDb().collection(COL.users).doc(more.id).update({ rajipo: 200, monthlyRajipo: 200, monthlyRajipoMonth: month })
    const { monthly, lifetime } = await getLeaderboard(full, 'K9', `${month}-01`)
    expect(monthly.top.map((r) => [r.rank, r.points, r.isMe])).toEqual([[1, 200, false], [2, 100, true]])
    expect(lifetime.top.map((r) => [r.rank, r.points, r.isMe])).toEqual([[1, 9000, true], [2, 200, false]])
    // Last month's total is still on the document, and doesn't count for this one.
    await adminDb().collection(COL.users).doc(more.id).update({ monthlyRajipoMonth: '2020-01' })
    expect((await getLeaderboard(full, 'K9', `${month}-01`)).monthly.top.map((r) => r.points)).toEqual([100, 0])
  })

  it('still shows me when I am tied with more people than the list holds', async () => {
    const tied = await Promise.all(Array.from({ length: 11 }, (_, i) => mkUser(`tie${String(i).padStart(2, '0')}`, 'K8')))
    const { top, me } = (await getLeaderboard(tied[10], 'K8', `${today.slice(0, 7)}-01`)).monthly
    expect(top).toHaveLength(10)
    expect(top.some((r) => r.isMe) || me?.isMe).toBe(true)
  })

  it('never exposes Rajipo on public profiles', async () => {
    const p = await getPublicProfile(bobUsername())
    expect(p).not.toHaveProperty('rajipo')
    expect(p).not.toHaveProperty('email')
    expect(p?.streak).toBe(1)
  })
})

describe('Users', () => {
  it('takes a gender and birthday once, and never changes the gender after', async () => {
    const old = await mkUser('joinedearly', 'K12')
    const saved = async () => (await adminDb().collection(COL.users).doc(old.id).get()).data()
    await setMissingDetails(old, { gender: 'female' })
    await setMissingDetails(old, { gender: 'male', birthDate: '1999-06-15' })
    expect(await saved()).toMatchObject({ gender: 'female', birthDate: '1999-06-15', birthMonthDay: '06-15' })
  })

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

  it('gives people with the same name different usernames, even at the same moment', async () => {
    const displayName = `Asha ${run}`
    const join = (n: number) =>
      createUserFromOnboarding({
        uid: `${run}_same${n}`,
        verifiedEmail: null,
        avatarUrl: null,
        displayName,
        kshetra: 'K1',
        timezone: 'Asia/Kolkata',
        birthDate: '2000-01-01',
        gender: 'female' as const,
      })
    await Promise.all([1, 2, 3].map(join))
    for (const n of [4, 5, 6, 7, 8, 9, 10, 11, 12]) await join(n)
    const all = await Promise.all(Array.from({ length: 12 }, async (_, i) => (await adminDb().collection(COL.users).doc(`${run}_same${i + 1}`).get()).data()!.username))
    expect(all.sort()).toEqual(Array.from({ length: 12 }, (_, i) => usernameFor(displayName, i + 1)).sort())
    const owner = await adminDb().collection(COL.usernames).doc(usernameFor(displayName, 12)).get()
    expect(owner.data()).toEqual({ uid: `${run}_same12` })
  })

  it('creates a new account exactly once on double submit', async () => {
    const input = {
      uid: `${run}_fresh`,
      verifiedEmail: `${run}@example.com`,
      avatarUrl: null,
      displayName: 'Fresh',
      kshetra: 'K1',
      timezone: 'Asia/Kolkata',
      birthDate: '2000-01-01',
      gender: 'female' as const,
    }
    await createUserFromOnboarding(input)
    await createUserFromOnboarding(input) // double submit: no second username
    expect((await adminDb().collection(COL.usernames).where('uid', '==', input.uid).get()).size).toBe(1)
    const stats = await getMyStats({ id: input.uid, role: 'member', kshetra: 'K1', adminKshetras: [] })
    expect(stats.rajipo).toBe(0)
  })

  it('editing your own profile never changes your username or a saved bio', async () => {
    const ref = adminDb().collection(COL.users).doc(`${run}_fresh`)
    await ref.update({ bio: 'kept' })
    const before = (await ref.get()).data() as UserDoc
    const me: Actor = { id: before.uid, role: 'member', kshetra: 'K1', adminKshetras: [] }
    const input = { displayName: 'Renamed', kshetra: 'K2', birthDate: '2000-02-03', username: 'sneaky', bio: null }
    expect(await updateProfile(me, input)).toEqual({ ok: true })
    const after = (await ref.get()).data() as UserDoc
    expect(after).toMatchObject({ displayName: 'Renamed', kshetra: 'K2', birthMonthDay: '02-03', username: before.username, usernameLower: before.usernameLower, bio: 'kept' })
  })
})
