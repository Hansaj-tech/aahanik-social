// Shared, client-safe constants.

export const KSHETRAS = ['K1', 'K2', 'K3', 'K4', 'K5', 'K6', 'K7', 'K8', 'K9', 'K10', 'K11', 'K12'] as const
export type Kshetra = (typeof KSHETRAS)[number]

// Task names, in display order. These exact strings are also referenced by
// Chaturmas texts (taskListMatch) to sync reading completion into the checklist.
export const TASK_NAMES = [
  'Morning Aarti',
  'Evening Aarti',
  '1st Mansi',
  '2nd Mansi',
  '3rd Mansi',
  'Vachnamrut Vanchan',
  'Swamini Vato Nu Vanchan',
  'Nitya Prerna Shravan',
  'Chesta',
  'Pooja',
] as const

export const POINTS_PER_TASK = 10

export const USERNAME_RE = /^[a-z0-9_]{3,20}$/
export const GUN_MIN = 10
export const GUN_MAX = 1000

export const FEED_SORTS = ['hot', 'new', 'top'] as const
export type FeedSort = (typeof FEED_SORTS)[number]
export const FEED_RANGES = ['day', 'week', 'month', 'all'] as const
export type FeedRange = (typeof FEED_RANGES)[number]
