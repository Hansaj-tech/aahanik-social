import 'server-only'
import { FieldValue } from 'firebase-admin/firestore'
import { adminDb, COL, SUBCOL, type ChaturmasConfigDoc, type ChaturmasFeedbackDoc, type ChaturmasProgressDoc, type ChaturmasTextDoc } from '@/db'
import { isAppAdmin, type Actor } from '@/lib/policy'
import { activeDate, setActivity } from '@/lib/dal/tracker'
import { getChaturmasDayNumber, type ChaturmasReading, type ChaturmasSeasonConfig, type ChaturmasText } from '@/lib/chaturmas'

function parseDate(d: string): Date {
  const [y, m, day] = d.split('-').map(Number)
  return new Date(y, m - 1, day)
}

export async function getSeasonConfig(): Promise<ChaturmasSeasonConfig | null> {
  const snap = await adminDb().collection(COL.config).doc('chaturmas').get()
  const c = snap.data() as ChaturmasConfigDoc | undefined
  if (!c) return null
  return { year: c.year, startDate: parseDate(c.startDate), endDate: parseDate(c.endDate), totalDays: c.totalDays }
}

export async function getTexts(): Promise<ChaturmasText[]> {
  const snap = await adminDb().collection(COL.chaturmasTexts).orderBy('order').get()
  return snap.docs.map((d) => d.data() as ChaturmasText)
}

export async function getReading(textId: string, day: number): Promise<ChaturmasReading | null> {
  const snap = await adminDb().collection(COL.chaturmasTexts).doc(textId).collection(SUBCOL.readings).doc(String(day)).get()
  if (!snap.exists) return null
  const r = snap.data()!
  return {
    day: r.day,
    textId,
    unitLabel: r.unitLabel,
    original: r.original,
    keyTeaching: r.keyTeaching,
    memorablePassage: r.memorablePassage,
    storyCard: r.storyCard,
  }
}

export async function getProgress(actor: Actor, textId: string): Promise<number[]> {
  const snap = await adminDb().collection(COL.users).doc(actor.id).collection(SUBCOL.chaturmasProgress).doc(textId).get()
  return (snap.data() as ChaturmasProgressDoc | undefined)?.completedDays ?? []
}

/**
 * Mark a day's reading as read. If it is today's reading and the text maps to
 * a daily task, tick that task too.
 */
export async function markRead(actor: Actor, textId: string, day: number): Promise<void> {
  const date = await activeDate(actor)
  const config = await getSeasonConfig()
  if (!config) throw new Error('Chaturmas is not configured')
  const currentDay = getChaturmasDayNumber(parseDate(date), config)
  if (!currentDay || day < 1 || day > currentDay) throw new Error('That reading is not available yet')
  const textSnap = await adminDb().collection(COL.chaturmasTexts).doc(textId).get()
  const text = textSnap.data() as ChaturmasTextDoc | undefined
  if (!text) throw new Error('Unknown text')

  const ref = adminDb().collection(COL.users).doc(actor.id).collection(SUBCOL.chaturmasProgress).doc(textId)
  await ref.set(
    { textId, completedDays: FieldValue.arrayUnion(day), lastReadDay: day, updatedAt: new Date().toISOString() },
    { merge: true },
  )

  if (day === currentDay && text.taskListMatch) {
    await setActivity(actor, text.taskListMatch, true).catch(() => {
      /* task inactive or renamed: reading progress is still saved */
    })
  }
}

export async function addFeedback(actor: Actor, day: number, note: string): Promise<void> {
  const ref = adminDb().collection(COL.chaturmasFeedback).doc()
  const doc: ChaturmasFeedbackDoc = { id: ref.id, userId: actor.id, day, date: await activeDate(actor), note, createdAt: new Date().toISOString() }
  await ref.set(doc)
}

// ---------- Admin ----------

export async function saveReading(actor: Actor, reading: ChaturmasReading): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const { textId, day, ...rest } = reading
  await adminDb()
    .collection(COL.chaturmasTexts)
    .doc(textId)
    .collection(SUBCOL.readings)
    .doc(String(day))
    .set({ day, ...rest, updatedBy: actor.id, updatedAt: new Date().toISOString() })
}

export async function seed(
  actor: Actor,
  data: {
    config: { year: number; startDate: string; endDate: string; totalDays: number }
    texts: Array<ChaturmasText & { readings: ChaturmasReading[] }>
  },
): Promise<void> {
  if (!isAppAdmin(actor)) throw new Error('Not authorized')
  const db = adminDb()
  // Chunked batches: a season's readings (texts x days) can exceed Firestore's 500-write batch limit.
  const pending: [FirebaseFirestore.DocumentReference, object][] = [[db.collection(COL.config).doc('chaturmas'), data.config]]
  for (const { readings, ...text } of data.texts) {
    pending.push([db.collection(COL.chaturmasTexts).doc(text.id), text])
    for (const r of readings) {
      const { textId, day, ...rest } = r
      pending.push([
        db.collection(COL.chaturmasTexts).doc(textId).collection(SUBCOL.readings).doc(String(day)),
        { day, ...rest, updatedBy: actor.id, updatedAt: new Date().toISOString() },
      ])
    }
  }
  for (let i = 0; i < pending.length; i += 450) {
    const chunkBatch = db.batch()
    for (const [ref, value] of pending.slice(i, i + 450)) chunkBatch.set(ref, value)
    await chunkBatch.commit()
  }
}
