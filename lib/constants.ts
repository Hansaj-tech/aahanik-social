// Shared, client-safe constants.

export const KSHETRAS = [
  'K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11', 'K12',
  'K13', 'K14', 'K15', 'K16', 'K17', 'BSS', 'Pre-BSS',
] as const
export type Kshetra = (typeof KSHETRAS)[number]

export const GENDERS = ['male', 'female'] as const
export type Gender = (typeof GENDERS)[number]

export const ACTIVITY_GROUPS = ['aarti', 'mansi', 'vanchan', 'pooja', 'other'] as const
export type ActivityGroup = (typeof ACTIVITY_GROUPS)[number]
export const GROUP_LABEL: Record<ActivityGroup, string> = {
  aarti: 'Aarti',
  mansi: 'Mansi',
  vanchan: 'Vanchan and shravan',
  pooja: 'Chesta and pooja',
  other: 'Other',
}

/**
 * Default tasks, seeded by migration and then editable by admins.
 * Main tasks fill the progress bar and make a 100% day; bonus tasks add Rajipo. Either keeps the streak.
 * Activity ids match the live (Firebase) app so history can be imported.
 */
export const DEFAULT_ACTIVITIES = [
  { id: 'morning-aarti', name: 'Shangar Aarti', group: 'aarti', kind: 'main' },
  { id: 'evening-aarti', name: 'Sandhya Aarti', group: 'aarti', kind: 'main' },
  { id: 'mansi-1', name: 'Mansi 1', group: 'mansi', kind: 'main' },
  { id: 'mansi-2', name: 'Mansi 2', group: 'mansi', kind: 'main' },
  { id: 'mansi-3', name: 'Mansi 3', group: 'mansi', kind: 'main' },
  { id: 'vachnamrut-vanchan', name: 'Vachnamrut', group: 'vanchan', kind: 'main' },
  { id: 'swamini-vato-vanchan', name: 'Swamini Vato', group: 'vanchan', kind: 'main' },
  { id: 'nitya-prerna-shravan', name: 'Nitya Prerna', group: 'vanchan', kind: 'main' },
  { id: 'chesta', name: 'Chesta', group: 'pooja', kind: 'main' },
  { id: 'pooja', name: 'Pooja', group: 'pooja', kind: 'main' },
  { id: 'mangla-aarti', name: 'Mangla Aarti', group: 'aarti', kind: 'bonus' },
  { id: 'rajbhog-aarti', name: 'Rajbhog Aarti', group: 'aarti', kind: 'bonus' },
  { id: 'shayan-aarti', name: 'Shayan Aarti', group: 'aarti', kind: 'bonus' },
  { id: 'mansi-4', name: 'Mansi 4', group: 'mansi', kind: 'bonus' },
  { id: 'mansi-5', name: 'Mansi 5', group: 'mansi', kind: 'bonus' },
  { id: 'bhajan', name: 'Bhajan', group: 'other', kind: 'bonus' },
  { id: 'dhyan', name: 'Dhyan', group: 'other', kind: 'bonus' },
  { id: 'seva', name: 'Seva', group: 'other', kind: 'bonus' },
  { id: 'satsang-sabha', name: 'Satsang Sabha', group: 'other', kind: 'bonus' },
  { id: 'niyam', name: 'Niyam', group: 'other', kind: 'bonus' },
] as const

export const DEFAULT_POINTS = 10
/** Extra Rajipo on top of a main task's own points, awarded once a day when every active main task gets done. */
export const DEFAULT_PERFECT_DAY_BONUS = 20

/** Before this local hour, you are still filling in yesterday's Aahanik. */
export const DAY_START_HOUR = 3
/** How many days back the Home date picker lets you still fill in a missed Aahanik. */
export const BACKFILL_DAYS = 3

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/
/** Picked from "Other" in the ગુણ compose flow, for someone without an app account — a type + a manually-typed name instead of a tag. */
export const GUN_OTHER_PERSON_TYPES = ['Sant', 'Haribhakt', 'Karyakar', 'Balak'] as const
export const GUN_OTHER_PERSON_NAME_MAX = 60
export const GUN_MIN = 10
export const GUN_MAX = 1000
export const GUN_COMMENT_MAX = 500
/** Lowercase, no leading '#', letters/numbers/underscore only — enforced on both the admin's preset list and the feed filter. */
export const HASHTAG_RE = /^[a-z0-9_]{1,30}$/

/** Rajipo awarded to the person who takes the action — sharing, commenting, or praising a ગુણ. Mentioned on the onboarding page. */
export const GUN_POST_POINTS = 10
export const GUN_COMMENT_POINTS = 5
export const GUN_PRAISE_POINTS = 1

export const FEED_SORTS = ['hot', 'new', 'top'] as const
export type FeedSort = (typeof FEED_SORTS)[number]
export const FEED_RANGES = ['day', 'week', 'month', 'all'] as const
export type FeedRange = (typeof FEED_RANGES)[number]
