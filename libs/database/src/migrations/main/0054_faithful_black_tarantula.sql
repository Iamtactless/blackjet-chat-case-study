CREATE TABLE "session_assigned_admins" (
	"session_id" uuid NOT NULL,
	"admin_id" uuid NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	"assigned_by" uuid,
	"is_active" boolean DEFAULT true NOT NULL,
	"unassigned_at" timestamp with time zone,
	"unassigned_by" uuid,
	"unassigned_reason" varchar,
	CONSTRAINT "session_assigned_admins_session_id_admin_id_pk" PRIMARY KEY("session_id","admin_id")
);
--> statement-breakpoint
ALTER TABLE "session_assigned_admins" ADD CONSTRAINT "session_assigned_admins_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_assigned_admins" ADD CONSTRAINT "session_assigned_admins_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_assigned_admins" ADD CONSTRAINT "session_assigned_admins_assigned_by_admins_id_fk" FOREIGN KEY ("assigned_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_assigned_admins" ADD CONSTRAINT "session_assigned_admins_unassigned_by_admins_id_fk" FOREIGN KEY ("unassigned_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_session_assigned_admins_session_id" ON "session_assigned_admins" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_session_assigned_admins_admin_id" ON "session_assigned_admins" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "idx_session_assigned_admins_is_active" ON "session_assigned_admins" USING btree ("is_active");--> statement-breakpoint
CREATE INDEX "idx_session_assigned_admins_assigned_at" ON "session_assigned_admins" USING btree ("assigned_at");