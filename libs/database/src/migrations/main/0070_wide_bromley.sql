ALTER TABLE "session_events" ALTER COLUMN "event_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."session_event_type";--> statement-breakpoint
CREATE TYPE "public"."session_event_type" AS ENUM('text', 'attachment', 'user_join', 'user_left', 'admin_joined', 'admin_left', 'end_chat_initiated', 'end_chat_canceled', 'end_chat_session', 'system_message');--> statement-breakpoint
ALTER TABLE "session_events" ALTER COLUMN "event_type" SET DATA TYPE "public"."session_event_type" USING "event_type"::"public"."session_event_type";--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_public_user_identifier" ON "session_participants" USING btree ("public_user_identifier") WHERE "session_participants"."public_user_identifier" IS NOT NULL;