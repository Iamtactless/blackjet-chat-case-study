ALTER TABLE "messages" ADD COLUMN "sequence_number" integer NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "unread_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "last_read_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "session_participants" ADD COLUMN "last_read_message_id" uuid;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "total_messages" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "last_message_id" uuid;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "last_message_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "last_message_preview" varchar(100);--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "last_message_sender_type" varchar(10);--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "last_message_sender_name" varchar(255);--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "counters_verified_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_last_read_message_id_messages_id_fk" FOREIGN KEY ("last_read_message_id") REFERENCES "public"."messages"("id") ON DELETE no action ON UPDATE no action;