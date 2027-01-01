// Firestore document shapes — replaces the old Drizzle db/schema.ts.
// Firestore has no enums/constraints/foreign keys; those rules now live in
// the DAL functions that read/write these shapes (lib/dal/*.ts), same as
// authorization already does.

import type { Gender } from '@/lib/constants'

export type Role = 'member' | 'kshetra_admin' | 'admin'
export type GunStatus = 'pending' | 'approved' | 'rejected' | 'hidden'
export type ActivityKind = 'main' | 'bonus'

/** users/{uid} */
export interface UserDoc {
  uid: string
  email: string | null
  username: string
  usernameLower: string
  displayName: string
  displayNameLower: string
  avatarUrl: string | null
  bio: string | null
  kshetra: string
  kshetraChangedAt: string | null // ISO datetime, null until first change
  role: Role
  /** The Kshetras a Kshetra admin looks after. Empty for everyone else. */
  adminKshetras: string[]
  streak: number
  rajipo: number
  monthlyRajipo: number
  monthlyRajipoMonth: string // 'YYYY-MM', lazily reset when stale
  weeklyRajipo: number
  weeklyRajipoWeek: string // date key of that week's Monday, lazily reset when stale
  /** Denormalized leaderboard counters, maintained in lib/dal/tracker.ts's setActivity
   * so lib/dal/leaderboard.ts never has to fan out per-member subcollection queries. */
  daysLoggedCount: number
  monthlyDaysLoggedCount: number // shares monthlyRajipoMonth's lazy reset
  perfectDaysCount: number
  monthlyPerfectDaysCount: number // shares monthlyRajipoMonth's lazy reset
  longestStreak: number
  lastSubmittedDate: string | null // 'YYYY-MM-DD'
  timezone: string
  birthDate: string | null // 'YYYY-MM-DD', collected at onboarding; null for members who joined before this existed
  /** 'MM-DD', denormalized from birthDate so "who's having a birthday today" can be a plain equality filter, not a full scan. */
  birthMonthDay: string | null
  /** Asked at sign-up, and once of anyone who joined before that; never changed after. Decides "bhai" or "ben" (lib/format.ts). */
  gender?: Gender | null
  timezoneChangedAt?: string | null // ISO datetime of the last change; absent on older docs
  sawLogsNotice: boolean
  /** Calendar year the "Year in Aahanik" birthday celebration last showed for, so it shows at most once per birthday even across devices. Undefined/null = never shown. */
  lastCelebratedBirthdayYear?: number | null
  /** Medals (lib/medals.ts) already shown to them when earned, so none pops up twice. Missing until the first. */
  seenMedals?: string[]
  fcmTokens: string[]
  /** Signed-out session cookies, `${expSeconds}:${sha256}` — getSession rejects these (lib/dal/session.ts). */
  revokedSessions?: string[]
  /** Photo uploads today (uploadDay = UTC date key) — caps lib/dal/uploads.ts at DAILY_UPLOAD_LIMIT. */
  uploadDay?: string
  uploadCount?: number
  createdAt: string // ISO datetime
}

/** usernames/{usernameLower} — reservation doc, enforces uniqueness */
export interface UsernameDoc {
  uid: string
}

/** users/{uid}/activityLogs/{dateKey} — dateKey = 'YYYY-MM-DD' */
export interface ActivityLogDoc {
  date: string
  kshetra: string // denormalized for kshetra-scoped admin/leaderboard queries
  activities: Record<string, { points: number; createdAt: string }>
  totalPoints: number
  /** Reported as "No Aahanik": nothing done, but the day still counts for the streak. */
  none?: boolean
  /** Already in the person's days-logged count. Missing on older days, which always are. */
  counted?: boolean
}

/** users/{uid}/bonusTaskCompletions/{activityId} — one-time bonus ticks */
export interface BonusCompletionDoc {
  activityId: string
  points: number
  createdAt: string
  date: string
}

/** users/{uid}/perfectDays/{dateKey} */
export interface PerfectDayDoc {
  date: string
  createdAt: string
  /** Bonus Rajipo actually credited for this day, so unticking later refunds the right amount even if the configured bonus has since changed. */
  bonusPoints?: number
}

/** users/{uid}/reminders/{activityId} */
export interface ReminderPrefDoc {
  activityId: string
  enabled: boolean
  time: string // 'HH:MM'
  daysOfWeek: number[] // 0=Sun..6=Sat
}

/** activities/{id} — id is the slug */
export interface ActivityDoc {
  id: string
  name: string
  group: string
  kind: ActivityKind
  /** Bonus tasks only: groups them under their own heading (e.g. "Seva") instead of the
   * default "Bonus Rajipo" one. Unused, and always null, for 'main' tasks. */
  category?: string | null
  points: number
  order: number
  active: boolean
  oneTime: boolean
  startDate: string | null
  endDate: string | null
  link: string | null
  createdAt: string
}

export interface Bilingual {
  en: string
  gu: string
}

/** config/app — singleton */
export interface AppConfigData {
  dailyQuote?: string
  motivations?: string[]
  motivationHours?: number
  guruImages?: string[]
  vanchan?: {
    vachnamrut?: string
    /** Vachnamrut number — the link is built from it (lib/vanchan-links.ts), never pasted. */
    vachnamrutNo?: number | null
    swaminiVato?: string
    /** Swamini Vato by prakaran: chapter, starting no., and how many it reads from there. */
    vatoPrakaran?: number | null
    vatoBeg?: number | null
    vatoIncrement?: number | null
  }
  perfectDayBonus?: number
  /** Named groupings for bonus tasks (e.g. "Seva"), managed from Admin → Tasks. */
  bonusCategories?: string[]
  /** Preset hashtags an author can attach to a ગુણ (lib/dal/guns.ts's createGun only accepts
   * one of these, never a freeform tag), managed from Admin → Content. */
  gunHashtags?: string[]
}

export interface AppConfigDoc {
  data: AppConfigData
  updatedAt: string
  updatedBy: string | null
}

/** One of a gun's fixed non-member subject types, when it's about someone who isn't an app user. */
export type GunOtherPersonType = 'Sant' | 'Haribhakt' | 'Karyakar' | 'Balak'

/** guns/{id} */
export interface GunDoc {
  id: string
  authorId: string
  /** The real app user this ગુણ is about — null when otherSubject is set instead. */
  subjectId: string | null
  /** Set instead of subjectId when the ગુણ is about someone without an app account
   * (picked by type + a manually-typed name, not a search/tag). */
  otherSubject?: { type: GunOtherPersonType; name: string } | null
  body: string
  kshetra: string
  status: GunStatus
  praiseCount: number
  commentCount?: number
  aiAssisted: boolean
  /** Pathname of a private Vercel Blob (lib/dal/uploads.ts) — never a usable URL on its own. */
  photoPath?: string | null
  createdAt: string
  approvedAt: string | null
  reviewedBy: string | null
  rejectReason: string | null
  /** Set once the author edits the body after posting — shown as a small "edited" mark, same as WhatsApp. */
  editedAt?: string | null
  /** True once the author has been paid GUN_POST_POINTS — an edit sends an approved ગુણ back for review, and re-approval must not pay again. */
  postPointsAwarded?: boolean
  /** One of config/app's gunHashtags presets, or null — never a freeform string from the client. */
  hashtag?: string | null
}

/** guns/{id}/praises/{uid} — doc existence = already praised */
export interface GunPraiseDoc {
  createdAt: string
}

/** guns/{id}/comments/{id} */
export interface GunCommentDoc {
  id: string
  authorId: string
  body: string
  createdAt: string
}

/** announcements/{id} */
export interface AnnouncementDoc {
  id: string
  message: string
  kshetra: string | null // null = everyone
  createdBy: string | null
  createdAt: string
}

/** users/{uid}/seenAnnouncements/{announcementId} — replaces the old localStorage dismissal,
 * so it survives across devices and a cleared cache. */
export interface SeenAnnouncementDoc {
  announcementId: string
  seenAt: string
}

/** adminActions/{id} — audit log */
export interface AdminActionDoc {
  id: string
  actorId: string
  action: string
  targetId: string | null
  before: unknown
  after: unknown
  createdAt: string
}

/** chaturmasConfig/current */
export interface ChaturmasConfigDoc {
  year: number
  startDate: string
  endDate: string
  totalDays: number
}

/** chaturmasTexts/{id} */
export interface ChaturmasTextDoc {
  id: string
  name: string
  nameGu: string
  totalUnits: number
  order: number
  taskListMatch: string | null
  gradient: string
}

export interface ChaturmasStoryCard {
  title: Bilingual
  summary: Bilingual
  imageUrl: string
}

/** chaturmasTexts/{textId}/readings/{day} */
export interface ChaturmasReadingDoc {
  day: number
  unitLabel: Bilingual
  original: Bilingual
  keyTeaching: Bilingual
  memorablePassage: Bilingual
  storyCard: ChaturmasStoryCard
  updatedAt: string
  updatedBy: string | null
}

/** users/{uid}/chaturmasProgress/{textId} */
export interface ChaturmasProgressDoc {
  textId: string
  completedDays: number[]
  lastReadDay: number | null
  updatedAt: string
}

/** chaturmasFeedback/{id} */
export interface ChaturmasFeedbackDoc {
  id: string
  userId: string
  day: number
  date: string
  note: string
  createdAt: string
}
