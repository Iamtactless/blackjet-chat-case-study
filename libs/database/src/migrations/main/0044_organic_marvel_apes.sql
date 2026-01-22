CREATE TABLE "supervisor_session_entries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"entered_at" timestamp with time zone DEFAULT now() NOT NULL,
	"exited_at" timestamp with time zone,
	"is_active" boolean DEFAULT true NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "supervisor_session_entries" ADD CONSTRAINT "supervisor_session_entries_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supervisor_session_entries" ADD CONSTRAINT "supervisor_session_entries_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_supervisor_entries_admin_id" ON "supervisor_session_entries" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "idx_supervisor_entries_session_id" ON "supervisor_session_entries" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_supervisor_entries_is_active" ON "supervisor_session_entries" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_supervisor_entries_admin_session" ON "supervisor_session_entries" USING btree ("admin_id","session_id");