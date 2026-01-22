ALTER TABLE "session_events" ALTER COLUMN "event_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."session_event_type";--> statement-breakpoint
CREATE TYPE "public"."session_event_type" AS ENUM('TEXT', 'ATTACHMENT', 'USER_JOIN', 'USER_LEFT', 'ADMIN_JOINED', 'ADMIN_LEFT', 'END_CHAT_INITIATED', 'END_CHAT_CANCELED', 'END_CHAT_SESSION', 'SYSTEM_MESSAGE');--> statement-breakpoint
ALTER TABLE "session_events" ALTER COLUMN "event_type" SET DATA TYPE "public"."session_event_type" USING "event_type"::"public"."session_event_type";