ALTER TABLE "veriff_session" ADD COLUMN "front_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "back_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD COLUMN "selfie_file_id" uuid;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_front_file_id_s3_files_id_fk" FOREIGN KEY ("front_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_back_file_id_s3_files_id_fk" FOREIGN KEY ("back_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_selfie_file_id_s3_files_id_fk" FOREIGN KEY ("selfie_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;