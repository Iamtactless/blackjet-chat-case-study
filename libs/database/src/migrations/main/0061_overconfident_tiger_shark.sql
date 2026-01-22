ALTER TABLE "admins" ADD COLUMN "wildduck_email" varchar(128);--> statement-breakpoint
ALTER TABLE "admins" ADD COLUMN "wildduck_user_id" varchar(64);--> statement-breakpoint
ALTER TABLE "admins" ADD COLUMN "wildduck_email_enabled" boolean DEFAULT false;