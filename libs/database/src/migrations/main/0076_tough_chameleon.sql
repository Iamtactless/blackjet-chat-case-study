CREATE TYPE "public"."app_variable_data_type" AS ENUM('Float', 'Integer', 'Boolean', 'String', 'Date', 'Time', 'DateTime');--> statement-breakpoint
CREATE TYPE "public"."participant_left_reason" AS ENUM('DISCONNECTED', 'STATUS_OFFLINE', 'MANUALLY_LEFT', 'SESSION_RESOLVED');--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "category" varchar(255) DEFAULT 'GENERAL' NOT NULL;--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "data_type" "app_variable_data_type" DEFAULT 'String' NOT NULL;--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "active_status" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "is_currently_assigned" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "left_reason" "participant_left_reason";--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "messages_handled" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "first_response_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "customer_unread_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "primary_admin_id" uuid;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "primary_admin_assigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "first_admin_id" uuid;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "first_admin_assigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "assigned_admin_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "assigned_admin_ids" jsonb DEFAULT '[]'::jsonb NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_primary_admin_id_admins_id_fk" FOREIGN KEY ("primary_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_first_admin_id_admins_id_fk" FOREIGN KEY ("first_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_sessions_assigned_admin_count" ON "sessions" USING btree ("assigned_admin_count");--> statement-breakpoint
CREATE INDEX "idx_sessions_primary_admin" ON "sessions" USING btree ("primary_admin_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_unassigned_active" ON "sessions" USING btree ("status","assigned_admin_count","deleted_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_customer_unread" ON "sessions" USING btree ("status","customer_unread_count","assigned_admin_count");--> statement-breakpoint
CREATE INDEX "idx_sessions_last_message_at" ON "sessions" USING btree ("last_message_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_assigned_admin_ids" ON "sessions" USING gin ("assigned_admin_ids" jsonb_path_ops);--> statement-breakpoint
ALTER TABLE "app_variables" DROP COLUMN "label";