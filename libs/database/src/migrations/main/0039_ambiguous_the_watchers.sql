CREATE TYPE "public"."cron_job_log_status" AS ENUM('SUCCESS', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."cron_job_type" AS ENUM('MEMBERSHIP_DOWNGRADE', 'MEMBERSHIP_AWARD', 'RECURRING_PAYMENT', 'GRACE_TERMINATION');--> statement-breakpoint
CREATE TABLE "active_boutique_items" (
	"id" uuid PRIMARY KEY NOT NULL,
	"item_id" "item_type" NOT NULL,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone DEFAULT NULL
);
--> statement-breakpoint
CREATE TABLE "membership_cron_job_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"job_type" "cron_job_type" NOT NULL,
	"user_id" uuid NOT NULL,
	"user_membership_id" uuid,
	"status" "cron_job_log_status" NOT NULL,
	"error_message" text,
	"job_data" jsonb,
	"processed_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "payment_gateway_percentages" ALTER COLUMN "decimal_ratio" SET DATA TYPE numeric;--> statement-breakpoint
ALTER TABLE "active_boutique_items" ADD CONSTRAINT "active_boutique_items_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_cron_job_logs" ADD CONSTRAINT "membership_cron_job_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_cron_job_logs" ADD CONSTRAINT "membership_cron_job_logs_user_membership_id_user_memberships_id_fk" FOREIGN KEY ("user_membership_id") REFERENCES "public"."user_memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "active_boutique_items_deleted_at_idx" ON "active_boutique_items" USING btree ("deleted_at") WHERE "active_boutique_items"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_job_type_idx" ON "membership_cron_job_logs" USING btree ("job_type");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_user_id_idx" ON "membership_cron_job_logs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_status_idx" ON "membership_cron_job_logs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_processed_at_idx" ON "membership_cron_job_logs" USING btree ("processed_at");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_created_at_idx" ON "membership_cron_job_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_job_type_status_idx" ON "membership_cron_job_logs" USING btree ("job_type","status");--> statement-breakpoint
CREATE INDEX "membership_cron_job_logs_job_type_processed_at_idx" ON "membership_cron_job_logs" USING btree ("job_type","processed_at");