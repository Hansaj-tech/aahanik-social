import 'server-only'

export { adminDb, adminAuth, adminMessaging } from '@/lib/firebase-admin'
export * from './types'

/** Collection/subcollection path constants, so a rename only happens in one place. */
export const COL = {
  users: 'users',
  usernames: 'usernames',
  activities: 'activities',
  guns: 'guns',
  announcements: 'announcements',
  adminActions: 'adminActions',
  chaturmasTexts: 'chaturmasTexts',
  chaturmasFeedback: 'chaturmasFeedback',
  config: 'config',
} as const

export const SUBCOL = {
  activityLogs: 'activityLogs',
  bonusTaskCompletions: 'bonusTaskCompletions',
  perfectDays: 'perfectDays',
  /** One document, `tracker`: a rebuildable summary of the two above (lib/tracker-summary.ts). */
  summary: 'summary',
  reminders: 'reminders',
  chaturmasProgress: 'chaturmasProgress',
  praises: 'praises',
  comments: 'comments',
  /** guns/{id}/commentRewards/{uid} — exists once that person was paid for commenting on this ગુણ */
  commentRewards: 'commentRewards',
  readings: 'readings',
  seenAnnouncements: 'seenAnnouncements',
} as const
