CREATE TYPE "public"."admin_session_access_type" AS ENUM('CURRENT', 'PAST', 'SUPERVISOR');--> statement-breakpoint
CREATE TABLE "admin_session_access" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"session_id" uuid,
	"joined_at" timestamp with time zone DEFAULT now() NOT NULL,
	"left_at" timestamp with time zone,
	"access_type" "admin_session_access_type" NOT NULL,
	"can_access_messages" boolean DEFAULT false NOT NULL
);
--> statement-breakpoint
ALTER TABLE "admin_session_access" ADD CONSTRAINT "admin_session_access_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_session_access" ADD CONSTRAINT "admin_session_access_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_session_access_admin_id_index" ON "admin_session_access" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "admin_session_access_session_id_index" ON "admin_session_access" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "admin_session_access_access_type_index" ON "admin_session_access" USING btree ("access_type");--> statement-breakpoint
CREATE INDEX "admin_session_access_joined_at_index" ON "admin_session_access" USING btree ("joined_at");--> statement-breakpoint
CREATE INDEX "admin_session_access_left_at_index" ON "admin_session_access" USING btree ("left_at");