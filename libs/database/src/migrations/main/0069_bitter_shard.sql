ALTER TYPE "public"."chat_status" ADD VALUE 'IDLE';--> statement-breakpoint
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_resolved_by_admins_id_fk";
--> statement-breakpoint
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_reassigned_from_admins_id_fk";
--> statement-breakpoint
ALTER TABLE "session_participants" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "session_participants" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::text;--> statement-breakpoint
DROP TYPE "public"."participant_status";--> statement-breakpoint
CREATE TYPE "public"."participant_status" AS ENUM('ONLINE', 'OFFLINE', 'IDLE');--> statement-breakpoint
ALTER TABLE "session_participants" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::"public"."participant_status";--> statement-breakpoint
ALTER TABLE "session_participants" ALTER COLUMN "status" SET DATA TYPE "public"."participant_status" USING "status"::"public"."participant_status";--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "status" SET DEFAULT 'ACTIVE'::text;--> statement-breakpoint
DROP TYPE "public"."session_status";--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('ACTIVE', 'RESOLVED');--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "status" SET DEFAULT 'ACTIVE'::"public"."session_status";--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "status" SET DATA TYPE "public"."session_status" USING "status"::"public"."session_status";--> statement-breakpoint
DROP INDEX "idx_session_participants_presence_status";--> statement-breakpoint
DROP INDEX "idx_session_participants_presence_update";--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "last_activity_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "last_activity_at" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "public_user_identifier" varchar(255);--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "last_seen_message_id";--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "entered_supervisor_mode";--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "presence_status";--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "last_presence_update";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "resolved_at";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "resolved_by";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "admin_last_activity_at";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "admin_inactivity_reassigned_at";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "admin_disconnected_at";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "end_chat_response";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "reassigned_at";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "reassigned_from";--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "reassigned_reason";--> statement-breakpoint
DROP TYPE "public"."presence_status";