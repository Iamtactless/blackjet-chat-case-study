CREATE TABLE "payload_cms"."identity_verification_response_icon" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar NOT NULL,
	"asset_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "veriff_decision" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
ALTER TABLE "veriff_session" DISABLE ROW LEVEL SECURITY;--> statement-breakpoint
DROP TABLE "veriff_decision" CASCADE;--> statement-breakpoint
DROP TABLE "veriff_session" CASCADE;--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "latitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "longitude" numeric(10, 7);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "city" varchar(100);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "country" varchar(100);--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "timezone" varchar(50);--> statement-breakpoint
ALTER TABLE "user_profile_picture" ADD COLUMN "original_profile_pic_file_id" uuid;--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_asset_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_created_at_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_updated_at_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("updated_at");--> statement-breakpoint
ALTER TABLE "user_profile_picture" ADD CONSTRAINT "user_profile_picture_original_profile_pic_file_id_s3_files_id_fk" FOREIGN KEY ("original_profile_pic_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
DROP TYPE "public"."document_type";