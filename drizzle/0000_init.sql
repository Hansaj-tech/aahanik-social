CREATE TYPE "public"."gun_status" AS ENUM('pending', 'approved', 'rejected', 'hidden');--> statement-breakpoint
CREATE TYPE "public"."role" AS ENUM('member', 'kshetra_admin', 'admin');--> statement-breakpoint
CREATE TABLE "announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"message" text NOT NULL,
	"kshetra" text,
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chaturmas_config" (
	"id" text PRIMARY KEY NOT NULL,
	"year" integer NOT NULL,
	"start_date" date NOT NULL,
	"end_date" date NOT NULL,
	"total_days" integer NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chaturmas_feedback" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"day" integer NOT NULL,
	"date" date NOT NULL,
	"note" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "chaturmas_progress" (
	"user_id" uuid NOT NULL,
	"text_id" text NOT NULL,
	"completed_days" integer[] DEFAULT '{}'::int[] NOT NULL,
	"last_read_day" integer,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "chaturmas_progress_user_id_text_id_pk" PRIMARY KEY("user_id","text_id")
);
--> statement-breakpoint
CREATE TABLE "chaturmas_readings" (
	"text_id" text NOT NULL,
	"day" integer NOT NULL,
	"unit_label" jsonb NOT NULL,
	"original" jsonb NOT NULL,
	"key_teaching" jsonb NOT NULL,
	"memorable_passage" jsonb NOT NULL,
	"story_card" jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid,
	CONSTRAINT "chaturmas_readings_text_id_day_pk" PRIMARY KEY("text_id","day")
);
--> statement-breakpoint
CREATE TABLE "chaturmas_texts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"name_gu" text NOT NULL,
	"total_units" integer NOT NULL,
	"order" integer NOT NULL,
	"task_list_match" text,
	"gradient" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "daily_logs" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"tasks" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"chaturmas_readings" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"submitted" boolean DEFAULT false NOT NULL,
	"submitted_at" timestamp with time zone,
	"points_awarded" integer DEFAULT 0 NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "daily_logs_user_id_date_pk" PRIMARY KEY("user_id","date")
);
--> statement-breakpoint
CREATE TABLE "gun_praises" (
	"gun_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "gun_praises_gun_id_user_id_pk" PRIMARY KEY("gun_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "guns" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"author_id" uuid NOT NULL,
	"subject_id" uuid NOT NULL,
	"body" text NOT NULL,
	"kshetra" text NOT NULL,
	"status" "gun_status" DEFAULT 'pending' NOT NULL,
	"praise_count" integer DEFAULT 0 NOT NULL,
	"ai_assisted" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"approved_at" timestamp with time zone,
	"reviewed_by" uuid,
	"reject_reason" text,
	CONSTRAINT "gun_not_self" CHECK ("guns"."author_id" <> "guns"."subject_id"),
	CONSTRAINT "gun_body_len" CHECK (char_length("guns"."body") between 10 and 1000),
	CONSTRAINT "gun_praise_nonneg" CHECK ("guns"."praise_count" >= 0)
);
--> statement-breakpoint
CREATE TABLE "legacy_users" (
	"email" text PRIMARY KEY NOT NULL,
	"firebase_uid" text NOT NULL,
	"display_name" text,
	"kshetra" text,
	"wallet" integer DEFAULT 0 NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL,
	"is_admin" boolean DEFAULT false NOT NULL,
	"is_kshetra_admin" boolean DEFAULT false NOT NULL,
	"admin_kshetras" text[],
	"daily_logs" jsonb DEFAULT '[]'::jsonb NOT NULL,
	"claimed_by" uuid
);
--> statement-breakpoint
CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"clerk_id" text NOT NULL,
	"email" text,
	"username" text NOT NULL,
	"display_name" text NOT NULL,
	"avatar_url" text,
	"bio" text,
	"kshetra" text NOT NULL,
	"role" "role" DEFAULT 'member' NOT NULL,
	"admin_kshetras" text[] DEFAULT '{}'::text[] NOT NULL,
	"streak" integer DEFAULT 0 NOT NULL,
	"rajipo" integer DEFAULT 0 NOT NULL,
	"last_submitted_date" date,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "users_clerk_id_unique" UNIQUE("clerk_id"),
	CONSTRAINT "users_username_unique" UNIQUE("username"),
	CONSTRAINT "username_format" CHECK ("users"."username" ~ '^[a-z0-9_]{3,20}$'),
	CONSTRAINT "display_name_len" CHECK (char_length("users"."display_name") between 1 and 60),
	CONSTRAINT "bio_len" CHECK ("users"."bio" is null or char_length("users"."bio") <= 280)
);
--> statement-breakpoint
ALTER TABLE "announcements" ADD CONSTRAINT "announcements_created_by_users_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chaturmas_feedback" ADD CONSTRAINT "chaturmas_feedback_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chaturmas_progress" ADD CONSTRAINT "chaturmas_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chaturmas_progress" ADD CONSTRAINT "chaturmas_progress_text_id_chaturmas_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."chaturmas_texts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chaturmas_readings" ADD CONSTRAINT "chaturmas_readings_text_id_chaturmas_texts_id_fk" FOREIGN KEY ("text_id") REFERENCES "public"."chaturmas_texts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chaturmas_readings" ADD CONSTRAINT "chaturmas_readings_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "daily_logs" ADD CONSTRAINT "daily_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gun_praises" ADD CONSTRAINT "gun_praises_gun_id_guns_id_fk" FOREIGN KEY ("gun_id") REFERENCES "public"."guns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "gun_praises" ADD CONSTRAINT "gun_praises_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guns" ADD CONSTRAINT "guns_author_id_users_id_fk" FOREIGN KEY ("author_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guns" ADD CONSTRAINT "guns_subject_id_users_id_fk" FOREIGN KEY ("subject_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "guns" ADD CONSTRAINT "guns_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "legacy_users" ADD CONSTRAINT "legacy_users_claimed_by_users_id_fk" FOREIGN KEY ("claimed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "gun_praises_user_idx" ON "gun_praises" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "guns_status_approved_idx" ON "guns" USING btree ("status","approved_at");--> statement-breakpoint
CREATE INDEX "guns_status_praise_idx" ON "guns" USING btree ("status","praise_count");--> statement-breakpoint
CREATE INDEX "guns_subject_idx" ON "guns" USING btree ("subject_id");--> statement-breakpoint
CREATE INDEX "guns_author_idx" ON "guns" USING btree ("author_id");--> statement-breakpoint
CREATE INDEX "guns_kshetra_status_idx" ON "guns" USING btree ("kshetra","status");--> statement-breakpoint
CREATE INDEX "users_display_name_idx" ON "users" USING btree ("display_name");