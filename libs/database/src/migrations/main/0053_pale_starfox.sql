ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::text;--> statement-breakpoint
DROP TYPE "public"."chat_status";--> statement-breakpoint
CREATE TYPE "public"."chat_status" AS ENUM('ONLINE', 'OFFLINE');--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::"public"."chat_status";--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DATA TYPE "public"."chat_status" USING "status"::"public"."chat_status";--> statement-breakpoint
CREATE INDEX "admin_chat_status_last_activity_at_idx" ON "admin_chat_status" USING btree ("last_activity_at");