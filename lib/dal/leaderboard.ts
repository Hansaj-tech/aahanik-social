import 'server-only'
import { adminDb, COL, type UserDoc } from '@/db'
import type { Gender } from '@/lib/constants'
import { canSeeMembers, displayStreak, type Actor } from '@/lib/policy'
import { monthKey } from '@/lib/rajipo-period'

export interface LeaderRow {
  rank: number
  username: string
  displayName: string
  gender: Gender | null
  avatarUrl: string | null
  /** Rajipo gained in the board's period. */
  points: number
  /** Days of Aahanik in it. */
  tasks: number
  streak: number
  isMe: boolean
}

export interface Board {
  top: LeaderRow[]
  /** Me, when I am not in `top`. */
  me: LeaderRow | null
}

export interface LeaderboardView {
  kshetra: string
  monthly: Board
  lifetime: Board
}

const TOP = 10

/**
 * Kshetra leaderboards by Rajipo: gained in the month, and in a lifetime. Members see their own Kshetra; Kshetra admins
 * and super admins may look at the Kshetras they look after.
 *
 * Firestore has no server-side join/group-by, so instead of a per-member fan-out
 * of subcollection queries, the totals are read straight off each
 * user doc's denormalized counters (rajipo, monthlyRajipo and the day counts — maintained
 * transactionally in lib/dal/tracker.ts's setActivity). One query for the whole
 * Kshetra, however many members it has.
 */
export async function getLeaderboard(actor: Actor, kshetra: string, monthStart: string): Promise<LeaderboardView> {
  const target = kshetra === actor.kshetra || canSeeMembers(actor, kshetra) ? kshetra : actor.kshetra
  const usersSnap = await adminDb().collection(COL.users).where('kshetra', '==', target).get()
  const mk = monthKey(monthStart)

  const users = usersSnap.docs.map((d) => d.data() as UserDoc)
  // A month's totals stay on the document until the person next earns something.
  const thisMonth = (u: UserDoc, n: number) => (u.monthlyRajipoMonth === mk ? n : 0)
  return {
    kshetra: target,
    monthly: board(actor, users, (u) => thisMonth(u, u.monthlyRajipo), (u) => thisMonth(u, u.monthlyDaysLoggedCount)),
    lifetime: board(actor, users, (u) => u.rajipo, (u) => u.daysLoggedCount),
  }
}

function board(actor: Actor, users: UserDoc[], points: (u: UserDoc) => number, days: (u: UserDoc) => number): Board {
  // Most Rajipo first. Alphabetical order only settles who is listed first in a tie, never the rank number.
  const sorted = [...users].sort((a, b) => points(b) - points(a) || a.displayName.localeCompare(b.displayName))
  let rank = 0
  const ranked: LeaderRow[] = sorted.map((u, i) => {
    if (i === 0 || points(u) !== points(sorted[i - 1])) rank = i + 1
    return {
      rank,
      username: u.username,
      displayName: u.displayName,
      gender: u.gender ?? null,
      avatarUrl: u.avatarUrl,
      points: points(u),
      tasks: days(u),
      streak: displayStreak(u.streak, u.lastSubmittedDate),
      isMe: u.uid === actor.id,
    }
  })
  const top = ranked.slice(0, TOP)
  const me = ranked.find((r) => r.isMe) ?? null
  // By place in the list, not by rank: in a tie of more than ten, rank 1 can still miss the list.
  return { top, me: me && !top.includes(me) ? me : null }
}
