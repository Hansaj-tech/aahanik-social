import { sql } from 'drizzle-orm'
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  pgEnum,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'

export const roleEnum = pgEnum('role', ['member', 'kshetra_admin', 'admin'])
export const gunStatusEnum = pgEnum('gun_status', ['pending', 'approved', 'rejected', 'hidden'])
export const activityKindEnum = pgEnum('activity_kind', ['main', 'bonus'])

const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow()

export const users = pgTable(
  'users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    clerkId: text('clerk_id').notNull().unique(),
    email: text('email'),
    username: text('username').notNull().unique(),
    displayName: text('display_name').notNull(),
    avatarUrl: text('avatar_url'),
    bio: text('bio'),
    kshetra: text('kshetra').notNull(),
    /** Null until the first change. Rate-limits moving your whole score to another leaderboard. */
    kshetraChangedAt: timestamp('kshetra_changed_at', { withTimezone: true }),
    role: roleEnum('role').notNull().default('member'),
    adminKshetras: text('admin_kshetras').array().notNull().default(sql`'{}'::text[]`),
    // Public
    streak: integer('streak').notNull().default(0),
    // Private (owner only)
    rajipo: integer('rajipo').notNull().default(0),
    longestStreak: integer('longest_streak').notNull().default(0),
    /** Last day on which at least one main task was ticked. */
    lastSubmittedDate: date('last_submitted_date'),
    /** IANA timezone, used to work out the active day (3 AM cutoff) on the server. */
    timezone: text('timezone').notNull().default('Asia/Kolkata'),
    /** Has this member dismissed the notice that their Kshetra admin can see their daily logs? */
    sawLogsNotice: boolean('saw_logs_notice').notNull().default(false),
    /** Has this member dismissed the explainer for Rajipo, streak, and the gold seal? */
    sawFirstTimeGuide: boolean('saw_first_time_guide').notNull().default(false),
    createdAt: createdAt(),
  },
  (t) => [
    check('username_format', sql`${t.username} ~ '^[a-z0-9_]{3,20}$'`),
    check('display_name_len', sql`char_length(${t.displayName}) between 1 and 60`),
    check('bio_len', sql`${t.bio} is null or char_length(${t.bio}) <= 280`),
    index('users_display_name_idx').on(t.displayName),
  ],
)

/** Admin-editable task list. Main tasks fill the mala and count for the streak. */
export const activities = pgTable(
  'activities',
  {
    id: text('id').primaryKey(),
    name: text('name').notNull(),
    group: text('group').notNull().default('other'),
    kind: activityKindEnum('kind').notNull().default('bonus'),
    points: integer('points').notNull().default(10),
    order: integer('order').notNull().default(0),
    active: boolean('active').notNull().default(true),
    /** Once-ever task (e.g. a special event) instead of daily. */
    oneTime: boolean('one_time').notNull().default(false),
    startDate: date('start_date'),
    endDate: date('end_date'),
    /** Link to complete the task: a YouTube video, a reading, etc. */
    link: text('link'),
    createdAt: createdAt(),
  },
  (t) => [
    check('activity_id_format', sql`${t.id} ~ '^[a-z0-9-]{2,40}$'`),
    check('activity_points_range', sql`${t.points} between 0 and 1000`),
    check('activity_name_len', sql`char_length(${t.name}) between 1 and 60`),
    check('activity_main_not_one_time', sql`not (${t.kind} = 'main' and ${t.oneTime})`),
  ],
)

/** One row per task ticked on a day. Points are copied in, so later point changes don't rewrite history. */
export const activityLogs = pgTable(
  'activity_logs',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    activityId: text('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    points: integer('points').notNull(),
    createdAt: createdAt(),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.date, t.activityId] }),
    index('activity_logs_user_activity_idx').on(t.userId, t.activityId),
    index('activity_logs_date_idx').on(t.date),
  ],
)

/**
 * One row per day a user had every (then-current) main task done. Written
 * once, at tick time, using that day's main-task list — so it's a historical
 * fact that a later admin change to the main task list can't retroactively
 * add or remove. No points of its own; the leaderboard ranks by this count
 * before raw Rajipo, so a perfect-day streak can't be outranked by bonus tasks.
 */
export const perfectDays = pgTable(
  'perfect_days',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] }), index('perfect_days_user_idx').on(t.userId)],
)

export type AppConfigData = {
  dailyQuote?: string
  motivations?: string[]
  motivationHours?: number
  guruImages?: string[]
  vanchan?: { vachnamrut?: string; vachnamrutLink?: string; swaminiVato?: string; swaminiVatoLink?: string }
  achievementStages?: number[]
}

export const appConfig = pgTable('app_config', {
  id: text('id').primaryKey(), // 'main'
  data: jsonb('data').$type<AppConfigData>().notNull().default({}),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
})

export const guns = pgTable(
  'guns',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    authorId: uuid('author_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: uuid('subject_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    body: text('body').notNull(),
    kshetra: text('kshetra').notNull(),
    status: gunStatusEnum('status').notNull().default('pending'),
    praiseCount: integer('praise_count').notNull().default(0),
    aiAssisted: boolean('ai_assisted').notNull().default(false),
    createdAt: createdAt(),
    approvedAt: timestamp('approved_at', { withTimezone: true }),
    reviewedBy: uuid('reviewed_by').references(() => users.id, { onDelete: 'set null' }),
    rejectReason: text('reject_reason'),
  },
  (t) => [
    check('gun_not_self', sql`${t.authorId} <> ${t.subjectId}`),
    check('gun_body_len', sql`char_length(${t.body}) between 10 and 1000`),
    check('gun_praise_nonneg', sql`${t.praiseCount} >= 0`),
    index('guns_status_approved_idx').on(t.status, t.approvedAt),
    index('guns_status_praise_idx').on(t.status, t.praiseCount),
    index('guns_subject_idx').on(t.subjectId),
    index('guns_author_idx').on(t.authorId),
    index('guns_kshetra_status_idx').on(t.kshetra, t.status),
  ],
)

export const gunPraises = pgTable(
  'gun_praises',
  {
    gunId: uuid('gun_id')
      .notNull()
      .references(() => guns.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    createdAt: createdAt(),
  },
  (t) => [primaryKey({ columns: [t.gunId, t.userId] }), index('gun_praises_user_idx').on(t.userId)],
)

/** One row per browser the user has granted push permission on. */
export const pushSubscriptions = pgTable(
  'push_subscriptions',
  {
    endpoint: text('endpoint').primaryKey(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    p256dh: text('p256dh').notNull(),
    auth: text('auth').notNull(),
    createdAt: createdAt(),
  },
  (t) => [index('push_subscriptions_user_idx').on(t.userId)],
)

/** Per-task reminder, mirroring the Firebase app's ReminderPref. Empty daysOfWeek means every day. */
export const reminderPrefs = pgTable(
  'reminder_prefs',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    activityId: text('activity_id')
      .notNull()
      .references(() => activities.id, { onDelete: 'cascade' }),
    enabled: boolean('enabled').notNull().default(false),
    time: text('time').notNull().default('06:00'),
    daysOfWeek: integer('days_of_week').array().notNull().default(sql`'{}'::int[]`),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.activityId] }),
    check('reminder_time_format', sql`${t.time} ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'`),
  ],
)

/** Audit trail for admin actions that change another user's role, app config, or task points. */
export const adminActions = pgTable(
  'admin_actions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    actorId: uuid('actor_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    action: text('action').notNull(),
    /** Free-form label for what changed: a username, activity id, or 'main' for app config. */
    targetId: text('target_id'),
    before: jsonb('before'),
    after: jsonb('after'),
    createdAt: createdAt(),
  },
  (t) => [index('admin_actions_created_idx').on(t.createdAt)],
)

export const announcements = pgTable('announcements', {
  id: uuid('id').primaryKey().defaultRandom(),
  message: text('message').notNull(),
  kshetra: text('kshetra'),
  createdBy: uuid('created_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
})

// ---------- Chaturmas ----------

export type Bilingual = { en: string; gu: string }

export const chaturmasConfig = pgTable('chaturmas_config', {
  id: text('id').primaryKey(), // 'current'
  year: integer('year').notNull(),
  startDate: date('start_date').notNull(),
  endDate: date('end_date').notNull(),
  totalDays: integer('total_days').notNull(),
})

export const chaturmasTexts = pgTable('chaturmas_texts', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  nameGu: text('name_gu').notNull(),
  totalUnits: integer('total_units').notNull(),
  order: integer('order').notNull(),
  taskListMatch: text('task_list_match'),
  gradient: text('gradient').notNull(),
})

export const chaturmasReadings = pgTable(
  'chaturmas_readings',
  {
    textId: text('text_id')
      .notNull()
      .references(() => chaturmasTexts.id, { onDelete: 'cascade' }),
    day: integer('day').notNull(),
    unitLabel: jsonb('unit_label').$type<Bilingual>().notNull(),
    original: jsonb('original').$type<Bilingual>().notNull(),
    keyTeaching: jsonb('key_teaching').$type<Bilingual>().notNull(),
    memorablePassage: jsonb('memorable_passage').$type<Bilingual>().notNull(),
    storyCard: jsonb('story_card').$type<{ title: Bilingual; summary: Bilingual; imageUrl: string }>().notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    updatedBy: uuid('updated_by').references(() => users.id, { onDelete: 'set null' }),
  },
  (t) => [primaryKey({ columns: [t.textId, t.day] })],
)

export const chaturmasProgress = pgTable(
  'chaturmas_progress',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    textId: text('text_id')
      .notNull()
      .references(() => chaturmasTexts.id, { onDelete: 'cascade' }),
    completedDays: integer('completed_days').array().notNull().default(sql`'{}'::int[]`),
    lastReadDay: integer('last_read_day'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.textId] })],
)

export const chaturmasFeedback = pgTable('chaturmas_feedback', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),
  day: integer('day').notNull(),
  date: date('date').notNull(),
  note: text('note').notNull(),
  createdAt: createdAt(),
})

// Staging table for the one-time Firestore import. Rows are matched to Clerk
// accounts by verified email during onboarding, then marked claimed.
export const legacyUsers = pgTable('legacy_users', {
  email: text('email').primaryKey(),
  firebaseUid: text('firebase_uid').notNull(),
  displayName: text('display_name'),
  kshetra: text('kshetra'),
  wallet: integer('wallet').notNull().default(0),
  streak: integer('streak').notNull().default(0),
  isAdmin: boolean('is_admin').notNull().default(false),
  isKshetraAdmin: boolean('is_kshetra_admin').notNull().default(false),
  adminKshetras: text('admin_kshetras').array(),
  /** Per-day ticks from the live app: [{ date, activities: { [activityId]: points } }]. */
  dailyLogs: jsonb('daily_logs').$type<{ date: string; activities: Record<string, number> }[]>().notNull().default([]),
  longestStreak: integer('longest_streak').notNull().default(0),
  lastCompletedDate: date('last_completed_date'),
  claimedBy: uuid('claimed_by').references(() => users.id, { onDelete: 'set null' }),
})
