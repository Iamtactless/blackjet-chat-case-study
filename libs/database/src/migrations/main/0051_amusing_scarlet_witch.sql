ALTER TABLE "messages" ADD COLUMN "public_user_identifier" varchar;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "end_chat_prompted_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "end_chat_responded_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "end_chat_response" varchar;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "reassigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "reassigned_from" uuid;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "reassigned_reason" varchar;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_reassigned_from_admins_id_fk" FOREIGN KEY ("reassigned_from") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;