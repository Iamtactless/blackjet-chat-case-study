ALTER TABLE "message_attachments" DROP CONSTRAINT "message_attachments_message_id_messages_id_fk";
--> statement-breakpoint
ALTER TABLE "message_read_receipts" DROP CONSTRAINT "message_read_receipts_message_id_messages_id_fk";
--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" DROP CONSTRAINT "public_session_cleanup_logs_session_id_sessions_id_fk";
--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "session_exists" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "average_session_time_ms" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "slowest_session_time_ms" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "fastest_session_time_ms" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "memory_usage_mb" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "cpu_usage_percent" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "db_connection_count" integer;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "session_age_distribution" jsonb;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "error_category" text;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "retry_attempts" integer DEFAULT 0;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "performance_snapshot" jsonb;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "cleanup_context" jsonb;--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "environment" text DEFAULT 'production';--> statement-breakpoint
ALTER TABLE "public_session_cleanup_logs" ADD COLUMN "version" text DEFAULT '1.0.0';--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_read_receipts" ADD CONSTRAINT "message_read_receipts_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_error_category" ON "public_session_cleanup_logs" USING btree ("error_category");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_session_exists" ON "public_session_cleanup_logs" USING btree ("session_exists");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_environment" ON "public_session_cleanup_logs" USING btree ("environment");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_status_created" ON "public_session_cleanup_logs" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_performance_created" ON "public_session_cleanup_logs" USING btree ("execution_time_ms","created_at");--> statement-breakpoint
CREATE INDEX "idx_public_session_cleanup_logs_status_performance" ON "public_session_cleanup_logs" USING btree ("status","execution_time_ms","created_at");