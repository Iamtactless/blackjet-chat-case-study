CREATE TYPE "public"."membership_downgrade_log_status" AS ENUM('SUCCESS', 'FAILED', 'SKIPPED');--> statement-breakpoint
CREATE TABLE "membership_downgrade_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"old_membership_id" uuid NOT NULL,
	"new_membership_id" uuid,
	"status" "membership_downgrade_log_status" NOT NULL,
	"error_message" text,
	"processed_at" timestamp NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "shortcodes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"query" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "shortcodes_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "membership_downgrade_logs" ADD CONSTRAINT "membership_downgrade_logs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_downgrade_logs" ADD CONSTRAINT "membership_downgrade_logs_old_membership_id_memberships_id_fk" FOREIGN KEY ("old_membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_downgrade_logs" ADD CONSTRAINT "membership_downgrade_logs_new_membership_id_memberships_id_fk" FOREIGN KEY ("new_membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "shortcodes_name_idx" ON "shortcodes" USING btree ("name");