DROP TABLE "daily_logs" CASCADE;--> statement-breakpoint
ALTER TABLE "legacy_users" ADD COLUMN "longest_streak" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "legacy_users" ADD COLUMN "last_completed_date" date;