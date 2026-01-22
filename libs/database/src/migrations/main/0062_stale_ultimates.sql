CREATE TYPE "public"."financial_refund_cron_job_type" AS ENUM('FINANCIAL_TRANSACTION_REFUNDS');--> statement-breakpoint
CREATE TYPE "public"."push_notification_status" AS ENUM('pending', 'processing', 'completed', 'failed', 'partial');--> statement-breakpoint
CREATE TYPE "public"."homecard_assignment_status" AS ENUM('ACTIVE', 'DISMISSED', 'SNOOZED');--> statement-breakpoint
ALTER TYPE "public"."session_event_type" ADD VALUE 'end_chat_initiated' BEFORE 'end_chat_session';--> statement-breakpoint
ALTER TYPE "public"."session_event_type" ADD VALUE 'end_chat_canceled' BEFORE 'end_chat_session';--> statement-breakpoint
CREATE TABLE "financial_transactions_refund_cron_job_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"job_type" "financial_refund_cron_job_type" NOT NULL,
	"refund_details_id" uuid NOT NULL,
	"status" "cron_job_log_status" NOT NULL,
	"error_message" text,
	"job_data" jsonb,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "payment_webhooks" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid,
	"user_id" uuid,
	"payment_transaction_id" varchar(100) DEFAULT '' NOT NULL,
	"webhook_type" varchar(50) DEFAULT '' NOT NULL,
	"webhook_response" jsonb DEFAULT '{}' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_notification_logs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"notification_id" uuid NOT NULL,
	"device_token" text NOT NULL,
	"success_at" timestamp with time zone,
	"message_id" text,
	"error_code" varchar,
	"error_message" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "push_notifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"custom_id" varchar,
	"title" varchar NOT NULL,
	"body" text NOT NULL,
	"image" text,
	"data" jsonb,
	"total_tokens" integer DEFAULT 0 NOT NULL,
	"success_count" integer DEFAULT 0 NOT NULL,
	"failure_count" integer DEFAULT 0 NOT NULL,
	"status" "push_notification_status" DEFAULT 'pending',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"completed_at" timestamp with time zone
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
ALTER TABLE "homecards" ADD COLUMN "notification_id" uuid;--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_cron_job_logs" ADD CONSTRAINT "financial_transactions_refund_cron_job_logs_refund_details_id_financial_transactions_refund_details_id_fk" FOREIGN KEY ("refund_details_id") REFERENCES "public"."financial_transactions_refund_details"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_webhooks" ADD CONSTRAINT "payment_webhooks_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_webhooks" ADD CONSTRAINT "payment_webhooks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "push_notification_logs" ADD CONSTRAINT "push_notification_logs_notification_id_push_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."push_notifications"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD CONSTRAINT "user_homecard_assignments_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD CONSTRAINT "user_homecard_assignments_homecard_id_homecards_id_fk" FOREIGN KEY ("homecard_id") REFERENCES "public"."homecards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_job_type_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("job_type");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_status_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_processed_at_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("processed_at");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_created_at_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_job_type_status_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("job_type","status");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_job_type_processed_at_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("job_type","processed_at");--> statement-breakpoint
CREATE INDEX "fin_refund_cron_job_logs_refund_details_id_idx" ON "financial_transactions_refund_cron_job_logs" USING btree ("refund_details_id");--> statement-breakpoint
CREATE INDEX "payment_webhooks_transaction_id_idx" ON "payment_webhooks" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "payment_webhooks_user_id_idx" ON "payment_webhooks" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "payment_webhooks_payment_transaction_id_idx" ON "payment_webhooks" USING btree ("payment_transaction_id");--> statement-breakpoint
CREATE INDEX "payment_webhooks_webhook_type_idx" ON "payment_webhooks" USING btree ("webhook_type");--> statement-breakpoint
CREATE INDEX "payment_webhooks_user_created_idx" ON "payment_webhooks" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "payment_webhooks_transaction_created_idx" ON "payment_webhooks" USING btree ("transaction_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_push_notification_logs_notification_id" ON "push_notification_logs" USING btree ("notification_id");--> statement-breakpoint
CREATE INDEX "idx_push_notification_logs_device_token" ON "push_notification_logs" USING btree ("device_token");--> statement-breakpoint
CREATE INDEX "idx_push_notification_logs_success_at" ON "push_notification_logs" USING btree ("success_at");--> statement-breakpoint
CREATE INDEX "idx_push_notification_logs_created_at" ON "push_notification_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_push_notification_logs_updated_at" ON "push_notification_logs" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "idx_push_notifications_status" ON "push_notifications" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_push_notifications_created_at" ON "push_notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_push_notifications_updated_at" ON "push_notifications" USING btree ("updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "uq_push_notifications_custom_id" ON "push_notifications" USING btree ("custom_id") WHERE "push_notifications"."custom_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "user_homecard_assignments_user_homecard_idx" ON "user_homecard_assignments" USING btree ("user_id","homecard_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_user_id_idx" ON "user_homecard_assignments" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_homecard_id_idx" ON "user_homecard_assignments" USING btree ("homecard_id");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_status_idx" ON "user_homecard_assignments" USING btree ("status");--> statement-breakpoint
CREATE INDEX "user_homecard_assignments_snoozed_until_idx" ON "user_homecard_assignments" USING btree ("snoozed_until") WHERE "user_homecard_assignments"."snoozed_until" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "homecards" ADD CONSTRAINT "homecards_notification_id_push_notifications_id_fk" FOREIGN KEY ("notification_id") REFERENCES "public"."push_notifications"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "homecards_label_idx" ON "homecards" USING btree ("label");--> statement-breakpoint
CREATE INDEX "homecards_notification_id_idx" ON "homecards" USING btree ("notification_id");--> statement-breakpoint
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