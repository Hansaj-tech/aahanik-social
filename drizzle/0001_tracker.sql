CREATE TYPE "public"."activity_kind" AS ENUM('main', 'bonus');--> statement-breakpoint
CREATE TABLE "activities" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"group" text DEFAULT 'other' NOT NULL,
	"kind" "activity_kind" DEFAULT 'bonus' NOT NULL,
	"points" integer DEFAULT 10 NOT NULL,
	"order" integer DEFAULT 0 NOT NULL,
	"active" boolean DEFAULT true NOT NULL,
	"one_time" boolean DEFAULT false NOT NULL,
	"start_date" date,
	"end_date" date,
	"link" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_id_format" CHECK ("activities"."id" ~ '^[a-z0-9-]{2,40}$'),
	CONSTRAINT "activity_points_range" CHECK ("activities"."points" between 0 and 1000),
	CONSTRAINT "activity_name_len" CHECK (char_length("activities"."name") between 1 and 60),
	CONSTRAINT "activity_main_not_one_time" CHECK (not ("activities"."kind" = 'main' and "activities"."one_time"))
);
--> statement-breakpoint
CREATE TABLE "activity_logs" (
	"user_id" uuid NOT NULL,
	"date" date NOT NULL,
	"activity_id" text NOT NULL,
	"points" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "activity_logs_user_id_date_activity_id_pk" PRIMARY KEY("user_id","date","activity_id")
);
--> statement-breakpoint
CREATE TABLE "app_config" (
	"id" text PRIMARY KEY NOT NULL,
	"data" jsonb DEFAULT '{}'::jsonb NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_by" uuid
);
--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "longest_streak" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "timezone" text DEFAULT 'Asia/Kolkata' NOT NULL;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "activity_logs" ADD CONSTRAINT "activity_logs_activity_id_activities_id_fk" FOREIGN KEY ("activity_id") REFERENCES "public"."activities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "app_config" ADD CONSTRAINT "app_config_updated_by_users_id_fk" FOREIGN KEY ("updated_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "activity_logs_user_activity_idx" ON "activity_logs" USING btree ("user_id","activity_id");--> statement-breakpoint
CREATE INDEX "activity_logs_date_idx" ON "activity_logs" USING btree ("date");