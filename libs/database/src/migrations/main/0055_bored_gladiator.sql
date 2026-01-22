CREATE TYPE "public"."session_event_type" AS ENUM('text', 'attachment', 'user_join', 'user_left', 'user_disconnected', 'user_reconnected', 'admin_joined', 'admin_left', 'added_new_admin', 'end_chat_session', 'system_message', 'session_transferred', 'session_escalated');--> statement-breakpoint
CREATE TABLE "session_events" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"session_id" uuid NOT NULL,
	"event_type" "session_event_type" NOT NULL,
	"actor_user_id" uuid,
	"actor_admin_id" uuid,
	"actor_name" varchar(255),
	"actor_type" varchar(50),
	"target_user_id" uuid,
	"target_admin_id" uuid,
	"target_name" varchar(255),
	"target_type" varchar(50),
	"message_id" uuid,
	"event_data" jsonb,
	"metadata" jsonb,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "sessions" DROP CONSTRAINT "sessions_assigned_admin_id_admins_id_fk";
--> statement-breakpoint
DROP INDEX "idx_sessions_assigned_admin_id";--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_actor_user_id_users_id_fk" FOREIGN KEY ("actor_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_actor_admin_id_admins_id_fk" FOREIGN KEY ("actor_admin_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_target_user_id_users_id_fk" FOREIGN KEY ("target_user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_target_admin_id_admins_id_fk" FOREIGN KEY ("target_admin_id") REFERENCES "public"."admins"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_events" ADD CONSTRAINT "session_events_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_session_events_timeline" ON "session_events" USING btree ("session_id","created_at","event_type");--> statement-breakpoint
CREATE INDEX "idx_session_events_session_created" ON "session_events" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_session_events_type" ON "session_events" USING btree ("event_type");--> statement-breakpoint
CREATE INDEX "idx_session_events_actor_admin" ON "session_events" USING btree ("actor_admin_id");--> statement-breakpoint
CREATE INDEX "idx_session_events_actor_user" ON "session_events" USING btree ("actor_user_id");--> statement-breakpoint
CREATE INDEX "idx_session_events_message" ON "session_events" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "idx_session_events_admin_activity" ON "session_events" USING btree ("actor_admin_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_session_events_target_admin" ON "session_events" USING btree ("target_admin_id");--> statement-breakpoint
CREATE INDEX "idx_session_events_target_user" ON "session_events" USING btree ("target_user_id");--> statement-breakpoint
ALTER TABLE "sessions" DROP COLUMN "assigned_admin_id";