CREATE TYPE "public"."presence_status" AS ENUM('online', 'idle', 'offline');--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "presence_status" "presence_status" DEFAULT 'offline' NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "last_presence_update" timestamp with time zone DEFAULT now();--> statement-breakpoint
CREATE INDEX "idx_session_participants_presence_status" ON "session_participants" USING btree ("presence_status");--> statement-breakpoint
CREATE INDEX "idx_session_participants_presence_update" ON "session_participants" USING btree ("last_presence_update");