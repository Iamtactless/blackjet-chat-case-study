/* 
    Unfortunately in current drizzle-kit version we can't automatically get name for primary key.
    We are working on making it available!

    Meanwhile you can:
        1. Check pk name in your database, by running
            SELECT constraint_name FROM information_schema.table_constraints
            WHERE table_schema = 'public'
                AND table_name = 'gst_rates'
                AND constraint_type = 'PRIMARY KEY';
        2. Uncomment code below and paste pk name manually
        
    Hope to release this update as soon as possible
*/

-- ALTER TABLE "gst_rates" DROP CONSTRAINT "<constraint_name>";--> statement-breakpoint
ALTER TABLE "airports" ADD COLUMN "app_airport_image_file_id" uuid;--> statement-breakpoint
ALTER TABLE "gst_rates" ADD COLUMN "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL;--> statement-breakpoint
ALTER TABLE "pilot_profile_picture" ADD COLUMN "profile_pic_id" uuid;--> statement-breakpoint
ALTER TABLE "user_pets" ADD COLUMN "picture_id" uuid;--> statement-breakpoint
ALTER TABLE "user_profile_picture" ADD COLUMN "profile_pic_file_id" uuid;--> statement-breakpoint
ALTER TABLE "user_special_needs" ADD COLUMN "infant_age_proof_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "front_recording_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "back_recording_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "selfie_recording_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "front_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "back_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "selfie_file_id" uuid;--> statement-breakpoint
ALTER TABLE "airports" ADD CONSTRAINT "airports_app_airport_image_file_id_s3_files_id_fk" FOREIGN KEY ("app_airport_image_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pilot_profile_picture" ADD CONSTRAINT "pilot_profile_picture_profile_pic_id_s3_files_id_fk" FOREIGN KEY ("profile_pic_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pets" ADD CONSTRAINT "user_pets_picture_id_s3_files_id_fk" FOREIGN KEY ("picture_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profile_picture" ADD CONSTRAINT "user_profile_picture_profile_pic_file_id_s3_files_id_fk" FOREIGN KEY ("profile_pic_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_special_needs" ADD CONSTRAINT "user_special_needs_infant_age_proof_file_id_s3_files_id_fk" FOREIGN KEY ("infant_age_proof_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_front_recording_file_id_s3_files_id_fk" FOREIGN KEY ("front_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_back_recording_file_id_s3_files_id_fk" FOREIGN KEY ("back_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_selfie_recording_file_id_s3_files_id_fk" FOREIGN KEY ("selfie_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_front_file_id_s3_files_id_fk" FOREIGN KEY ("front_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_back_file_id_s3_files_id_fk" FOREIGN KEY ("back_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_selfie_file_id_s3_files_id_fk" FOREIGN KEY ("selfie_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;