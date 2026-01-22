CREATE TYPE "public"."display_preferences" AS ENUM('DEFAULT', 'DARK', 'LIGHT');--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"push_notifications" boolean DEFAULT false,
	"location_feature" boolean DEFAULT false,
	"sync_flight_with_calendar" boolean DEFAULT false,
	"automatic_invoice_to_email" boolean DEFAULT true,
	"display_preferences" "display_preferences" DEFAULT 'DEFAULT',
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_preferences_user_id_idx" ON "user_preferences" USING btree ("user_id");