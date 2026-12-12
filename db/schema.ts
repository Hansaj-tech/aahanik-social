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
    role: roleEnum('role').notNull().default('member'),
    adminKshetras: text('admin_kshetras').array().notNull().default(sql`'{}'::text[]`),
    // Public
    streak: integer('streak').notNull().default(0),
    // Private (owner only)
    rajipo: integer('rajipo').notNull().default(0),
    lastSubmittedDate: date('last_submitted_date'),
    createdAt: createdAt(),
  },
  (t) => [
    check('username_format', sql`${t.username} ~ '^[a-z0-9_]{3,20}$'`),
    check('display_name_len', sql`char_length(${t.displayName}) between 1 and 60`),
    check('bio_len', sql`${t.bio} is null or char_length(${t.bio}) <= 280`),
    index('users_display_name_idx').on(t.displayName),
  ],
)

export const dailyLogs = pgTable(
  'daily_logs',
  {
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    date: date('date').notNull(),
    tasks: jsonb('tasks').$type<Record<string, boolean>>().notNull().default({}),
    chaturmasReadings: jsonb('chaturmas_readings').$type<Record<string, boolean>>().notNull().default({}),
    submitted: boolean('submitted').notNull().default(false),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    pointsAwarded: integer('points_awarded').notNull().default(0),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  (t) => [primaryKey({ columns: [t.userId, t.date] })],
)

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
  dailyLogs: jsonb('daily_logs').$type<Record<string, unknown>[]>().notNull().default([]),
  claimedBy: uuid('claimed_by').references(() => users.id, { onDelete: 'set null' }),
})
