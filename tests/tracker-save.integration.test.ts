/** Saving ticks and the summary that goes with them, against the Firebase Emulator Suite. */
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { adminDb, COL, SUBCOL, type ActivityDoc, type UserDoc } from '@/db'
import { forgetSettings } from '@/lib/dal/config'
import { applyTicks, getTracker, setActivity } from '@/lib/dal/tracker'
import { getGunCounts, getMedalStats, markMedalsSeen } from '@/lib/dal/medals'
import { earnedMedals } from '@/lib/medals'
import { NO_AAHANIK } from '@/lib/ticks'
import { activeDateFor, addDays, type Actor } from '@/lib/policy'
import { monthKey, weekKey } from '@/lib/rajipo-period'
import { BACKFILL_DAYS, DEFAULT_PERFECT_DAY_BONUS as BONUS } from '@/lib/constants'
import { getYearInAahanik } from '@/lib/dal/year-in-aahanik'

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
    sawLogsNotice: true, fcmTokens: [], createdAt: '', ...extra,
  } satisfies UserDoc)
  return { id, role: 'member', kshetra: 'K1', adminKshetras: [] }
}
const on = (ids: string[], done = true, date = today) => ids.map((id) => ({ id, done, date }))
const read = async (a: Actor) => (await user(a.id).get()).data() as UserDoc
const view = async (a: Actor) => {
  return getTracker(a, TZ)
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
  it('a main task an admin has hidden is no longer needed for a Super day, and past days keep theirs', async () => {
    const a = await person('hidden')
    await applyTicks(a, on(MAIN, true, yesterday), TZ)
    const last = adminDb().collection(COL.activities).doc(MAIN[2])
    await last.update({ active: false })
    forgetSettings()
    try {
      await applyTicks(a, on(MAIN.slice(0, 2)), TZ)
      expect(await read(a)).toMatchObject({ rajipo: 30 + 20 + 2 * BONUS, perfectDaysCount: 2, streak: 2 })
      expect((await view(a)).activities.map((t) => t.id)).not.toContain(MAIN[2])
    } finally {
      await last.update({ active: true })
      forgetSettings()
    }
  })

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
    expect(await applyTicks(a, on([MAIN[0]], false), TZ)).toMatchObject({ rajipo: 20, streak: 1, days: { [today]: { points: 20 } } })
    expect(await read(a)).toMatchObject({ rajipo: 20, perfectDaysCount: 0, streak: 1, longestStreak: 1, lastSubmittedDate: today })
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

  it('counts a late save for the day it was made, and refuses anything too old or not here yet', async () => {
    const a = await person('late')
    const res = await applyTicks(a, [...on([MAIN[0]], true, yesterday), ...on([MAIN[1]], true, addDays(today, -BACKFILL_DAYS)), ...on([MAIN[1]], true, addDays(today, -BACKFILL_DAYS - 1)), ...on([MAIN[2]], true, addDays(today, 1))], TZ)
    expect(res.rejected.map((r) => r.id)).toEqual([MAIN[1], MAIN[2]])
    const t = await getTracker(a, TZ)
    expect(t).toMatchObject({ done: [], rajipo: 20 })
    expect(t.pastDays.map((d) => d.done)).toEqual([[MAIN[0]], [], [MAIN[1]]])
  })

  it('allows a one-time task once, and gives the points back if it is unticked', async () => {
    const a = await person('once')
    expect((await setActivity(a, ONCE, true, 'today', TZ)).rajipo).toBe(10)
    expect((await setActivity(a, ONCE, true, 'today', TZ)).rajipo).toBe(10)
    expect((await getTracker(a, TZ)).done).toContain(ONCE)
    expect((await setActivity(a, ONCE, false, 'today', TZ)).rajipo).toBe(0)
  })
})

describe('medals', () => {
  it('are earned by the save itself, and lost if it is undone', async () => {
    const a = await person('medal')
    expect((await applyTicks(a, on(MAIN, true, yesterday), TZ)).tally).toMatchObject({ best: { full: 1 }, counts: { full: 1 } })
    const both = await applyTicks(a, on(MAIN), TZ)
    expect(both).toMatchObject({ longestStreak: 2, tally: { best: { full: 2 }, counts: { full: 2 } } })
    expect(earnedMedals(await getMedalStats(await read(a)))).toEqual(['first-light', 'super-day'])
    expect((await applyTicks(a, on([MAIN[0]], false), TZ)).tally).toMatchObject({ best: { full: 1 }, counts: { full: 1 } })
  })

  it('count the whole history of someone whose saved summary is from before medals', async () => {
    const a = await person('before', { rajipo: 1200 })
    await Promise.all(
      Array.from({ length: 40 }, (_, i) => addDays(today, -i - 1)).map((date) =>
        user(a.id).collection(SUBCOL.activityLogs).doc(date).set({ date, kshetra: 'K1', activities: Object.fromEntries(['morning-aarti', 'evening-aarti', 'chesta'].map((id) => [id, { points: 10, createdAt: '' }])), totalPoints: 30 }),
      ),
    )
    await user(a.id).collection(SUBCOL.summary).doc('tracker').set({ v: 2, rajipo: 1200, base: { date: addDays(today, -9), runs: {}, recordedRun: 0, lastRecorded: null }, days: {}, oneTime: [] })
    expect(earnedMedals(await getMedalStats(await read(a)))).toEqual(['first-light', 'streak-7', 'aarti-7', 'rajipo-1k', 'streak-30', 'chesta-30'])
  })

  it('count ગુણ written but not sent back, and remember what was shown', async () => {
    const a = await person('writer')
    const guns = adminDb().collection(COL.guns)
    const ids = ['pending', 'approved', 'hidden', 'rejected'].map((status) => ({ status, ref: guns.doc(`${run}-${status}`) }))
    await Promise.all(ids.map(({ status, ref }) => ref.set({ authorId: a.id, status })))
    expect(await getGunCounts(a.id)).toEqual({ gunsWritten: 3, gunsApproved: 2 })
    await Promise.all(ids.map(({ ref }) => ref.delete()))
    await markMedalsSeen(a, ['first-light'])
    await markMedalsSeen(a, ['first-light', 'gun-1'])
    expect((await read(a)).seenMedals).toEqual(['first-light', 'gun-1'])
  })
})

describe('the streak is days with anything recorded', () => {
  it('starts with one bonus task, and ends when it is unticked', async () => {
    const a = await person('one')
    expect((await applyTicks(a, on([EXTRA]), TZ)).streak).toBe(1)
    expect(await read(a)).toMatchObject({ streak: 1, longestStreak: 1, lastSubmittedDate: today, perfectDaysCount: 0 })
    expect((await applyTicks(a, on([EXTRA], false), TZ)).streak).toBe(0)
    expect(await read(a)).toMatchObject({ streak: 0, lastSubmittedDate: null })
  })

  it('“No Aahanik” keeps it, earns nothing, and is not a day of Aahanik on the leaderboard', async () => {
    const a = await person('none')
    await applyTicks(a, on([MAIN[0]], true, yesterday), TZ)
    const res = await applyTicks(a, on([NO_AAHANIK]), TZ)
    expect(res).toMatchObject({ streak: 2, rajipo: 10, rejected: [], days: { [today]: { none: true, done: [], points: 0 } } })
    expect(await read(a)).toMatchObject({ streak: 2, lastSubmittedDate: today, rajipo: 10, daysLoggedCount: 1, monthlyDaysLoggedCount: 1, perfectDaysCount: 0 })
    expect(await view(a)).toMatchObject({ none: true, streak: 2, week: expect.arrayContaining([{ date: today, mark: 'none' }]) })
    expect((await applyTicks(a, on([NO_AAHANIK], false), TZ)).streak).toBe(1)
  })

  it('ticking something replaces “No Aahanik”, and counts the day once', async () => {
    const a = await person('changed')
    await applyTicks(a, on([NO_AAHANIK]), TZ)
    expect(await applyTicks(a, on([MAIN[0]]), TZ)).toMatchObject({ streak: 1, days: { [today]: { none: false, done: [MAIN[0]] } } })
    expect((await read(a)).daysLoggedCount).toBe(1)
    // Refused while something is ticked.
    expect((await applyTicks(a, on([NO_AAHANIK]), TZ)).days[today].none).toBe(false)
    await applyTicks(a, on([MAIN[0]], false), TZ)
    await applyTicks(a, on([NO_AAHANIK]), TZ)
    await applyTicks(a, on([MAIN[0]]), TZ)
    expect((await read(a)).daysLoggedCount).toBe(1)
  })

  it('can be reported for a day that can still be filled in, but no further back', async () => {
    const a = await person('nonelate')
    expect((await applyTicks(a, on([NO_AAHANIK], true, yesterday), TZ)).streak).toBe(1)
    expect((await applyTicks(a, on([NO_AAHANIK], true, addDays(today, -BACKFILL_DAYS - 1)), TZ)).rejected).toHaveLength(1)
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
  const EXPECT = { streak: 24 }

  it('is made from someone’s existing history on their first visit', async () => {
    const a = await longTime('visit')
    const first = await view(a)
    expect(first).toMatchObject(EXPECT)
    expect(first.pastDays[0].points).toBe(30)
    expect(first.week.map((d) => d.mark)).toEqual(['full', 'some', 'full', 'full', 'full', 'full', 'empty'])
    // Everyone else sees the same streak, from the person's own document.
    expect(await read(a)).toMatchObject({ streak: 24, longestStreak: 24, lastSubmittedDate: yesterday })
    expect((await user(a.id).collection(SUBCOL.summary).doc('tracker').get()).exists).toBe(true)
    expect(await view(a)).toEqual(first)
  })

  it('is made by their first tick just as well', async () => {
    const a = await longTime('tick')
    const res = await applyTicks(a, on(MAIN), TZ)
    expect(res).toMatchObject({ streak: 25 })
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
    expect(await getTracker(a, TZ)).toMatchObject({ done: [MAIN[0]], todayPoints: 10, streak: 25 })
  })
})

describe('the year story', () => {
  it('counts from the last birthday up to this one, not the calendar year', async () => {
    const a = await person('birthday', { birthDate: '1999-06-15', birthMonthDay: '06-15', rajipo: 500, kshetra: run })
    await person('ahead', { rajipo: 900, kshetra: run })
    const log = (date: string, ids: string[], none = false) =>
      user(a.id).collection(SUBCOL.activityLogs).doc(date).set({ date, kshetra: run, activities: Object.fromEntries(ids.map((id) => [id, { points: 10, createdAt: '' }])), totalPoints: ids.length * 10, none })
    await Promise.all([
      log('2025-06-14', MAIN), // the year before
      log('2025-06-15', MAIN),
      log('2025-06-16', [], true), // "No Aahanik" keeps the streak here too
      log('2025-06-17', [EXTRA]),
      log('2026-06-14', [EXTRA]),
      log('2026-06-15', MAIN), // the birthday itself starts the next year
      user(a.id).collection(SUBCOL.perfectDays).doc('2025-06-15').set({ date: '2025-06-15', createdAt: '', bonusPoints: 20 }),
      user(a.id).collection(SUBCOL.perfectDays).doc('2026-06-15').set({ date: '2026-06-15', createdAt: '', bonusPoints: 20 }),
    ])
    const guns = adminDb().collection(COL.guns)
    const posts = [['in', a.id, 'x', '2025-06-15T00:30:00.000Z'], ['before', a.id, 'x', '2025-06-14T20:00:00.000Z'], ['about', 'x', a.id, '2026-01-01T00:00:00.000Z']]
    await Promise.all(posts.map(([id, authorId, subjectId, createdAt]) => guns.doc(`${run}-${id}`).set({ authorId, subjectId, status: 'approved', createdAt, praiseCount: 4 })))
    const me = { ...(await read(a)), birthMonthDay: '06-15' }
    expect(await getYearInAahanik(me, 2026)).toMatchObject({
      from: '2025-06-15', to: '2026-06-15', tasksCompleted: 5, perfectDays: 1, bestStreak: 3, gunsWritten: 1, gunsReceived: 1, praiseReceived: 4,
      rajipoEarned: 50 + 20 + 10, kshetraRank: 2, kshetraSize: 2,
    })
    await Promise.all(posts.map(([id]) => guns.doc(`${run}-${id}`).delete()))
  })
})
