CREATE TABLE "admin_supervisor_modes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"is_active" boolean DEFAULT false NOT NULL,
	"activated_at" timestamp with time zone,
	"deactivated_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "admin_supervisor_modes_admin_id_unique" UNIQUE("admin_id")
);
--> statement-breakpoint
ALTER TABLE "session_participants" DROP CONSTRAINT "uk_session_participants_session_user";--> statement-breakpoint
ALTER TABLE "session_participants" DROP CONSTRAINT "uk_session_participants_session_admin";--> statement-breakpoint
ALTER TABLE "admin_supervisor_modes" ADD CONSTRAINT "admin_supervisor_modes_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_admin_supervisor_modes_admin_id" ON "admin_supervisor_modes" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "idx_admin_supervisor_modes_is_active" ON "admin_supervisor_modes" USING btree ("is_active");--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_session_user" ON "session_participants" USING btree ("session_id","user_id") WHERE "session_participants"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_session_admin" ON "session_participants" USING btree ("session_id","admin_id") WHERE "session_participants"."admin_id" IS NOT NULL;