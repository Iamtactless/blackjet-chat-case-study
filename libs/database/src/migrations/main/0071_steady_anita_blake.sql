ALTER TABLE "user_logged_information" ADD COLUMN "latitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "longitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "city" varchar(100);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "country" varchar(100);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "timezone" varchar(50);