/** Saving ticks and the summary that goes with them, against the Firebase Emulator Suite. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminDb, COL, SUBCOL, type ActivityDoc, type UserDoc } from '@/db'
import { forgetSettings } from '@/lib/dal/config'
import { applyTicks, getTracker, setActivity } from '@/lib/dal/tracker'
import { NO_AAHANIK } from '@/lib/ticks'
import { activeDateFor, addDays, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { DEFAULT_PERFECT_DAY_BONUS as BONUS } from '@/lib/constants'

const TZ = 'Asia/Kolkata'
const today = activeDateFor(TZ)
const yesterday = addDays(today, -1)
const run = `s${Date.now().toString(36)}`
const MAIN = ['m1', 'm2', 'm3'].map((x) => `${run}-${x}`)
const EXTRA = `${run}-extra`
const ONCE = `${run}-once`
const user = (id: string) => adminDb().collection(COL.users).doc(id)

async function person(name: string, extra: Partial<UserDoc> = {}): Promise<Actor> {
  const id = `${run}_${name}`
  await user(id).set({
    uid: id, email: null, username: id, usernameLower: id, displayName: name, displayNameLower: name, avatarUrl: null, bio: null, kshetra: 'K1', kshetraChangedAt: null,
    birthDate: null, birthMonthDay: null,
    role: 'member', adminKshetras: [], streak: 0, rajipo: 0, monthlyRajipo: 0, monthlyRajipoMonth: monthKey(today), weeklyRajipo: 0, weeklyRajipoWeek: weekKey(today),
    daysLoggedCount: 0, monthlyDaysLoggedCount: 0, perfectDaysCount: 0, monthlyPerfectDaysCount: 0, longestStreak: 0, lastSubmittedDate: null, timezone: TZ,
    sawLogsNotice: true, lastCelebratedBadgeIndex: -1, fcmTokens: [], createdAt: '', ...extra,
  } satisfies UserDoc)
  return { id, role: 'member', kshetra: 'K1', adminKshetras: [] }
}
const on = (ids: string[], done = true, date = today) => ids.map((id) => ({ id, done, date }))
const read = async (a: Actor) => (await user(a.id).get()).data() as UserDoc
const view = async (a: Actor) => {
  const { hour: _, ...t } = await getTracker(a, TZ)
  return t
}

beforeAll(async () => {
  // Only this file's tasks are main tasks here, so a 100% day is these three.
  const others = await adminDb().collection(COL.activities).get()
  await Promise.all(others.docs.map((d) => d.ref.delete()))
  const task = (id: string, kind: ActivityDoc['kind'], oneTime = false): ActivityDoc => ({ id, name: id, group: 'other', kind, points: 10, order: 0, active: true, oneTime, startDate: null, endDate: null, link: null, createdAt: '' })
  await Promise.all([...MAIN.map((id) => task(id, 'main')), task(EXTRA, 'bonus'), task(ONCE, 'bonus', true)].map((t) => adminDb().collection(COL.activities).doc(t.id).set(t)))
  forgetSettings()
})

afterAll(async () => {
  await Promise.all([...MAIN, EXTRA, ONCE].map((id) => adminDb().collection(COL.activities).doc(id).delete()))
  const people = await adminDb().collection(COL.users).where('uid', '>=', run).where('uid', '<', `${run}~`).get()
  await Promise.all(people.docs.map((d) => adminDb().recursiveDelete(d.ref)))
  forgetSettings()
})

describe('saving ticks', () => {
  it('saves a group at once, and saving it again changes nothing', async () => {
    const a = await person('group')
    const res = await applyTicks(a, on([...MAIN, EXTRA]), TZ)
    expect(res).toMatchObject({ rajipo: 40 + BONUS, streak: 1, rejected: [], days: { [today]: { points: 40 + BONUS } } })
    expect(res.days[today].done.sort()).toEqual([...MAIN, EXTRA].sort())
    expect((await applyTicks(a, on([...MAIN, EXTRA]), TZ)).rajipo).toBe(40 + BONUS)
    expect(await read(a)).toMatchObject({ rajipo: 40 + BONUS, monthlyRajipo: 40 + BONUS, daysLoggedCount: 1, perfectDaysCount: 1, streak: 1, longestStreak: 1, lastSubmittedDate: today })
  })

  it('takes the bonus back when a 100% day is broken', async () => {
    const a = await person('broken')
    await applyTicks(a, on(MAIN), TZ)
    expect(await applyTicks(a, on([MAIN[0]], false), TZ)).toMatchObject({ rajipo: 20, streak: 0, days: { [today]: { points: 20 } } }) // no longer a full day
    expect(await read(a)).toMatchObject({ rajipo: 20, perfectDaysCount: 0, streak: 0, longestStreak: 1, lastSubmittedDate: null })
  })

  it('keeps the 100% bonus in the day’s points when something else is ticked afterwards', async () => {
    const a = await person('bonuskept')
    for (const id of MAIN) await setActivity(a, id, true, 'today', TZ)
    expect((await setActivity(a, EXTRA, true, 'today', TZ)).todayPoints).toBe(40 + BONUS)
    expect((await getTracker(a, TZ)).todayPoints).toBe(40 + BONUS)
  })

  it('does not ask for a main task that has ended', async () => {
    const id = `${run}-ended`
    const ref = adminDb().collection(COL.activities).doc(id)
    await ref.set({ id, name: id, group: 'other', kind: 'main', points: 10, order: 0, active: true, oneTime: false, startDate: null, endDate: '2026-01-01', link: null, createdAt: '' } satisfies ActivityDoc)
    forgetSettings()
    const a = await person('ended')
    expect((await applyTicks(a, on(MAIN), TZ)).rajipo).toBe(30 + BONUS)
    await ref.delete()
    forgetSettings()
  })

  it('leaves the new month alone when a day from last month is filled in', async () => {
    const a = await person('newmonth', { monthlyRajipo: 70, monthlyRajipoMonth: '2099-01', weeklyRajipo: 30, weeklyRajipoWeek: '2099-01-05', rajipo: 70 })
    await setActivity(a, MAIN[0], true, 'previous', TZ)
    expect(await read(a)).toMatchObject({ rajipo: 80, monthlyRajipo: 70, monthlyRajipoMonth: '2099-01', weeklyRajipo: 30 })
  })

  it('counts everything when two devices save at the same moment', async () => {
    const a = await person('two')
    await Promise.all([applyTicks(a, on([MAIN[0]]), TZ), applyTicks(a, on([MAIN[1]]), TZ), applyTicks(a, on([EXTRA]), TZ)])
    expect((await read(a)).rajipo).toBe(30)
    expect((await getTracker(a, TZ)).done.sort()).toEqual([MAIN[0], MAIN[1], EXTRA].sort())
  })

  it('saves the rest when one task is no longer available', async () => {
    const a = await person('partly')
    const res = await applyTicks(a, [...on([MAIN[0], 'no-such-task']), ...on([ONCE], true, yesterday)], TZ)
    expect(res.rejected.map((r) => r.id)).toEqual(['no-such-task', ONCE])
    expect(res.rajipo).toBe(10)
  })

  it('counts a late save for the day it was made, and refuses anything further back than the backfill window', async () => {
    const a = await person('late')
    const res = await applyTicks(a, [...on([MAIN[0]], true, yesterday), ...on([MAIN[1]], true, addDays(today, -2)), ...on([MAIN[2]], true, addDays(today, 1))], TZ)
    expect(res.rejected.map((r) => r.id)).toEqual([MAIN[2]])
    const t = await getTracker(a, TZ)
    expect(t).toMatchObject({ done: [], rajipo: 20 })
    expect(t.pastDays[0]).toMatchObject({ done: [MAIN[0]], points: 10 })
    expect(t.pastDays[1]).toMatchObject({ done: [MAIN[1]], points: 10 })
  })

  it('allows a one-time task once, and gives the points back if it is unticked', async () => {
    const a = await person('once')
    expect((await setActivity(a, ONCE, true, 'today', TZ)).rajipo).toBe(10)
    expect((await setActivity(a, ONCE, true, 'today', TZ)).rajipo).toBe(10)
    expect((await getTracker(a, TZ)).done).toContain(ONCE)
    expect((await setActivity(a, ONCE, false, 'today', TZ)).rajipo).toBe(0)
  })
})

describe('the streak is days with every main task done', () => {
  it('a bonus task alone never starts it; every main task does', async () => {
    const a = await person('one')
    expect((await applyTicks(a, on([EXTRA]), TZ)).streak).toBe(0) // a bonus task alone isn't a full day
    expect(await read(a)).toMatchObject({ streak: 0, longestStreak: 0, lastSubmittedDate: null, perfectDaysCount: 0 })
    expect((await applyTicks(a, on(MAIN), TZ)).streak).toBe(1)
    expect(await read(a)).toMatchObject({ streak: 1, longestStreak: 1, lastSubmittedDate: today, perfectDaysCount: 1 })
    expect((await applyTicks(a, on([MAIN[0]], false), TZ)).streak).toBe(0)
    expect(await read(a)).toMatchObject({ streak: 0, lastSubmittedDate: null })
  })

  it('“No Aahanik” is recorded and earns nothing, but does not extend the streak', async () => {
    const a = await person('none')
    await applyTicks(a, on([MAIN[0]], true, yesterday), TZ) // one of three mains: not a full day
    const res = await applyTicks(a, on([NO_AAHANIK]), TZ)
    expect(res).toMatchObject({ streak: 0, rajipo: 10, rejected: [], days: { [today]: { none: true, done: [], points: 0 } } })
    expect(await read(a)).toMatchObject({ streak: 0, lastSubmittedDate: null, rajipo: 10, daysLoggedCount: 1, monthlyDaysLoggedCount: 1, perfectDaysCount: 0 })
    expect(await view(a)).toMatchObject({ none: true, streak: 0, week: expect.arrayContaining([{ date: today, mark: 'none' }]) })
    expect((await applyTicks(a, on([NO_AAHANIK], false), TZ)).streak).toBe(0)
  })

  it('ticking something replaces “No Aahanik”, and counts the day once', async () => {
    const a = await person('changed')
    await applyTicks(a, on([NO_AAHANIK]), TZ)
    expect(await applyTicks(a, on([MAIN[0]]), TZ)).toMatchObject({ streak: 0, days: { [today]: { none: false, done: [MAIN[0]] } } }) // one of three mains still isn't a full day
    expect((await read(a)).daysLoggedCount).toBe(1)
    // Refused while something is ticked.
    expect((await applyTicks(a, on([NO_AAHANIK]), TZ)).days[today].none).toBe(false)
    await applyTicks(a, on([MAIN[0]], false), TZ)
    await applyTicks(a, on([NO_AAHANIK]), TZ)
    await applyTicks(a, on([MAIN[0]]), TZ)
    expect((await read(a)).daysLoggedCount).toBe(1)
  })

  it('can be reported for any backfillable day, but no further back', async () => {
    const a = await person('nonelate')
    expect((await applyTicks(a, on([NO_AAHANIK], true, yesterday), TZ)).streak).toBe(0) // never extends the streak
    expect((await applyTicks(a, on([NO_AAHANIK], true, addDays(today, -4)), TZ)).rejected).toHaveLength(1)
  })

  it('saves a swap between two tasks worth the same', async () => {
    const a = await person('swap')
    await applyTicks(a, on([MAIN[0]]), TZ)
    await applyTicks(a, [...on([MAIN[0]], false), ...on([MAIN[1]])], TZ)
    await user(a.id).collection(SUBCOL.summary).doc('tracker').delete() // so the day itself is read
    expect((await getTracker(a, TZ)).done).toEqual([MAIN[1]])
  })
})

describe('the summary', () => {
  /** Someone from before summaries: 40 days, all full except the 25th day back, and m2 missing on the 5th. */
  async function longTime(name: string) {
    const a = await person(name, { rajipo: 1190 })
    const w = adminDb().bulkWriter()
    for (let d = 1; d <= 40; d++) {
      const date = addDays(today, -d)
      if (d === 25) continue
      const ids = d === 5 ? [MAIN[0], MAIN[2]] : MAIN
      w.set(user(a.id).collection(SUBCOL.activityLogs).doc(date), { date, kshetra: 'K1', activities: Object.fromEntries(ids.map((id) => [id, { points: 10, createdAt: '' }])), totalPoints: ids.length * 10 })
      if (d !== 5) w.set(user(a.id).collection(SUBCOL.perfectDays).doc(date), { date, createdAt: '' })
    }
    await w.close()
    return a
  }
  // m2 missing on the 5th breaks the day-streak there too (not just m2's own task-streak), so the
  // unbroken run of full days is only the 4 most recent (d1-d4) — the longer 19-day run further
  // back (d6-d24, broken by d25's gap) is still the longest for longestStreak.
  const EXPECT = { streak: 4, streaks: { [MAIN[0]]: 24, [MAIN[1]]: 4, [MAIN[2]]: 24, [EXTRA]: 0 } }

  it('is made from someone’s existing history on their first visit', async () => {
    const a = await longTime('visit')
    const first = await view(a)
    expect(first).toMatchObject(EXPECT)
    expect(first.pastDays[0]).toMatchObject({ points: 30 })
    expect(first.week.map((d) => d.mark)).toEqual(['full', 'some', 'full', 'full', 'full', 'full', 'empty'])
    // Everyone else sees the same streak, from the person's own document.
    expect(await read(a)).toMatchObject({ streak: 4, longestStreak: 19, lastSubmittedDate: yesterday })
    expect((await user(a.id).collection(SUBCOL.summary).doc('tracker').get()).exists).toBe(true)
    expect(await view(a)).toEqual(first)
  })

  it('is made by their first tick just as well', async () => {
    const a = await longTime('tick')
    const res = await applyTicks(a, on(MAIN), TZ)
    // Today joins yesterday's 4-day full run (d1-d4); the task streaks are unaffected.
    expect(res).toMatchObject({ streak: 5, streaks: { [MAIN[0]]: 25, [MAIN[1]]: 5 } })
  })

  it('matches a fresh reading of the full history after many changes', async () => {
    const a = await longTime('match')
    await applyTicks(a, [...on(MAIN), ...on([MAIN[1]], false, yesterday)], TZ)
    await applyTicks(a, [...on([MAIN[0], EXTRA], true), ...on([MAIN[1]], true, yesterday), ...on([MAIN[2]], false)], TZ)
    const kept = await view(a)
    await user(a.id).collection(SUBCOL.summary).doc('tracker').delete()
    expect(await view(a)).toEqual(kept)
  })

  it('is rebuilt when an older version of the app saved a tick without it', async () => {
    const a = await longTime('older')
    await getTracker(a, TZ)
    await user(a.id).collection(SUBCOL.activityLogs).doc(today).set({ date: today, kshetra: 'K1', activities: { [MAIN[0]]: { points: 10, createdAt: '' } }, totalPoints: 10 })
    await user(a.id).update({ rajipo: 1200 })
    expect(await getTracker(a, TZ)).toMatchObject({ done: [MAIN[0]], todayPoints: 10, streaks: { [MAIN[0]]: 25 } })
  })
})
