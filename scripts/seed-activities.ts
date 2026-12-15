/**
 * One-time seed of the default Aahanik task catalog. Safe to re-run: skips
 * any id that already exists, so later admin edits are never overwritten.
 *
 *   pnpm tsx scripts/seed-activities.ts
 */
import { config } from 'dotenv'
config({ path: '.env.local', quiet: true })

import { adminDb } from './admin'
import type { ActivityDoc } from '../db/types'

// Ids match the live Firebase app. Order: 10 main tasks, then bonus tasks.
const ACTIVITIES: Omit<ActivityDoc, 'active' | 'oneTime' | 'startDate' | 'endDate' | 'link' | 'createdAt'>[] = [
  { id: 'morning-aarti', name: 'Morning Aarti', group: 'aarti', kind: 'main', points: 10, order: 1 },
  { id: 'evening-aarti', name: 'Evening Aarti', group: 'aarti', kind: 'main', points: 10, order: 2 },
  { id: 'mansi-1', name: '1st Mansi', group: 'mansi', kind: 'main', points: 10, order: 3 },
  { id: 'mansi-2', name: '2nd Mansi', group: 'mansi', kind: 'main', points: 10, order: 4 },
  { id: 'mansi-3', name: '3rd Mansi', group: 'mansi', kind: 'main', points: 10, order: 5 },
  { id: 'vachnamrut-vanchan', name: 'Vachnamrut Vanchan', group: 'vanchan', kind: 'main', points: 10, order: 6 },
  { id: 'swamini-vato-vanchan', name: 'Swamini Vato Nu Vanchan', group: 'vanchan', kind: 'main', points: 10, order: 7 },
  { id: 'nitya-prerna-shravan', name: 'Nitya Prerna Shravan', group: 'vanchan', kind: 'main', points: 10, order: 8 },
  { id: 'chesta', name: 'Chesta', group: 'pooja', kind: 'main', points: 10, order: 9 },
  { id: 'pooja', name: 'Pooja', group: 'pooja', kind: 'main', points: 10, order: 10 },
  { id: 'mangla-aarti', name: 'Mangla Aarti', group: 'aarti', kind: 'bonus', points: 10, order: 11 },
  { id: 'rajbhog-aarti', name: 'Rajbhog Aarti', group: 'aarti', kind: 'bonus', points: 10, order: 12 },
  { id: 'shayan-aarti', name: 'Shayan Aarti', group: 'aarti', kind: 'bonus', points: 10, order: 13 },
  { id: 'mansi-4', name: '4th Mansi', group: 'mansi', kind: 'bonus', points: 10, order: 14 },
  { id: 'mansi-5', name: '5th Mansi', group: 'mansi', kind: 'bonus', points: 10, order: 15 },
  { id: 'bhajan', name: 'Bhajan', group: 'other', kind: 'bonus', points: 10, order: 16 },
  { id: 'dhyan', name: 'Dhyan', group: 'other', kind: 'bonus', points: 10, order: 17 },
  { id: 'seva', name: 'Seva', group: 'other', kind: 'bonus', points: 10, order: 18 },
  { id: 'satsang-sabha', name: 'Satsang Sabha', group: 'other', kind: 'bonus', points: 10, order: 19 },
  { id: 'niyam', name: 'Niyam', group: 'other', kind: 'bonus', points: 10, order: 20 },
]

async function main() {
  const db = adminDb()
  const nowIso = new Date().toISOString()
  let created = 0
  for (const a of ACTIVITIES) {
    const ref = db.collection('activities').doc(a.id)
    if ((await ref.get()).exists) continue
    const doc: ActivityDoc = { ...a, active: true, oneTime: false, startDate: null, endDate: null, link: null, createdAt: nowIso }
    await ref.set(doc)
    created++
  }
  console.log(`Created ${created} of ${ACTIVITIES.length} activities (rest already existed)`)
}
main()
