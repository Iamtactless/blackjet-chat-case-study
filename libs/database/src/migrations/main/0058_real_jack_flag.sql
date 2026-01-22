CREATE TYPE "public"."homecard_assignment_status" AS ENUM('ACTIVE', 'DISMISSED', 'SNOOZED');--> statement-breakpoint
CREATE TABLE "push_notification_storage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar(255) NOT NULL,
	"value" text NOT NULL,
	"expires_at" timestamp with time zone,
	"is_expired" boolean DEFAULT false NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_homecard_assignments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"homecard_id" uuid NOT NULL,
	"status" "homecard_assignment_status" DEFAULT 'ACTIVE' NOT NULL,
	"viewed_at" timestamp with time zone,
	"closed_at" timestamp with time zone,
	"snoozed_until" timestamp with time zone,
	"safety_video_watched_at" timestamp with time zone,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "homecard_categories" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "homecard_survey_options" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "homecard_survey_records" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "homecard_surveys" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "homecard_types" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "user_homecard_activities" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "homecard_categories" CASCADE;--> statement-breakpoint
DROP TABLE "homecard_survey_options" CASCADE;--> statement-breakpoint
DROP TABLE "homecard_survey_records" CASCADE;--> statement-breakpoint
DROP TABLE "homecard_surveys" CASCADE;--> statement-breakpoint
DROP TABLE "homecard_types" CASCADE;--> statement-breakpoint
DROP TABLE "user_homecard_activities" CASCADE;--> statement-breakpoint
ALTER TABLE "homecards" DROP CONSTRAINT "homecards_category_slug_homecard_categories_slug_fk";
--> statement-breakpoint
ALTER TABLE "homecards" DROP CONSTRAINT "homecards_type_slug_homecard_types_slug_fk";
--> statement-breakpoint
ALTER TABLE "homecards" DROP CONSTRAINT "homecards_created_by_admins_id_fk";
--> statement-breakpoint
DROP INDEX "homecards_category_slug_idx";--> statement-breakpoint
DROP INDEX "homecards_type_slug_idx";--> statement-breakpoint
DROP INDEX "homecards_order_shown_idx";--> statement-breakpoint
ALTER TABLE "homecards" ADD COLUMN "push_notification_enabled" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "homecards" ADD COLUMN "push_notification_title" varchar;--> statement-breakpoint
ALTER TABLE "homecards" ADD COLUMN "push_notification_body" varchar;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD CONSTRAINT "user_homecard_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD CONSTRAINT "user_homecard_assignments_homecard_id_homecards_id_fk" FOREIGN KEY ("homecard_id") REFERENCES "public"."homecards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "push_notification_storage_key_idx" ON "push_notification_storage" USING btree ("key");--> statement-breakpoint
CREATE INDEX "push_notification_storage_expires_at_idx" ON "push_notification_storage" USING btree ("expires_at") WHERE "push_notification_storage"."expires_at" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "push_notification_storage_active_idx" ON "push_notification_storage" USING btree ("is_expired","expires_at") WHERE "push_notification_storage"."is_expired" = false;--> statement-breakpoint
CREATE INDEX "push_notification_storage_key_pattern_idx" ON "push_notification_storage" USING btree ("key");--> statement-breakpoint
CREATE UNIQUE INDEX "user_homecard_assignments_user_homecard_idx" ON "user_homecard_assignments" USING btree ("user_id","homecard_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_user_id_idx" ON "user_homecard_assignments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_homecard_id_idx" ON "user_homecard_assignments" USING btree ("homecard_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_status_idx" ON "user_homecard_assignments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_snoozed_until_idx" ON "user_homecard_assignments" USING btree ("snoozed_until") WHERE "user_homecard_assignments"."snoozed_until" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "homecards_label_idx" ON "homecards" USING btree ("label");--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "title";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "description";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "category_slug";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "type_slug";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "action_text";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "chip_text";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "chip_variant";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "icon_url";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "close_allowed";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "snooze_allowed";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "disappear_duration";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "order_shown";--> statement-breakpoint
ALTER TABLE "homecards" DROP COLUMN "created_by";--> statement-breakpoint
DROP TYPE "public"."survey_type";--> statement-breakpoint
DROP TYPE "public"."chip_variant";--> statement-breakpoint
DROP TYPE "public"."order_shown";