ALTER TABLE "user_logged_information" ADD COLUMN "login_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "logout_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "user_logged_information_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD CONSTRAINT "user_memberships_user_logged_information_id_user_logged_information_id_fk" FOREIGN KEY ("user_logged_information_id") REFERENCES "public"."user_logged_information"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_logged_information" DROP COLUMN "login_date_time";--> statement-breakpoint
ALTER TABLE "user_logged_information" DROP COLUMN "logout_date_time";