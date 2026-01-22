CREATE TYPE "public"."cleanup_operation_type" AS ENUM('BATCH_CLEANUP', 'SESSION_DELETION', 'SUMMARY');--> statement-breakpoint
CREATE TYPE "public"."cleanup_status" AS ENUM('SUCCESS', 'FAILED', 'PARTIAL', 'DRY_RUN');--> statement-breakpoint
CREATE TYPE "public"."cleanup_trigger" AS ENUM('SCHEDULED', 'MANUAL', 'SYSTEM');--> statement-breakpoint
CREATE TABLE "public_session_cleanup_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"execution_id" uuid NOT NULL,
	"session_id" uuid,
	"status" "cleanup_status" NOT NULL,
	"operation_type" "cleanup_operation_type" NOT NULL,
	"retention_days" integer,
	"batch_size" integer,
	"total_sessions_found" integer,
	"total_sessions_deleted" integer,
	"total_sessions_failed" integer,
	"execution_time_ms" integer,
	"started_at" timestamp with time zone,
	"completed_at" timestamp with time zone,
	"session_metadata" jsonb,
	"deletion_details" jsonb,
	"error_details" jsonb,
	"configuration" jsonb,
	"triggered_by" "cleanup_trigger" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD CONSTRAINT "public_session_cleanup_logs_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_execution_id" ON "public_session_cleanup_logs" USING btree ("execution_id");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_session_id" ON "public_session_cleanup_logs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_status" ON "public_session_cleanup_logs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_operation_type" ON "public_session_cleanup_logs" USING btree ("operation_type");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_started_at" ON "public_session_cleanup_logs" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_created_at" ON "public_session_cleanup_logs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_triggered_by" ON "public_session_cleanup_logs" USING btree ("triggered_by");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_status_operation" ON "public_session_cleanup_logs" USING btree ("status","operation_type");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_execution_status" ON "public_session_cleanup_logs" USING btree ("execution_id","status");