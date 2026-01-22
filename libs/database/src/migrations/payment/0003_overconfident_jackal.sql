CREATE TYPE "public"."document_type" AS ENUM('PASSPORT', 'DRIVERS_LICENSE', 'ID_CARD');--> statement-breakpoint
CREATE TABLE "s3_files" (
	"id" uuid PRIMARY KEY NOT NULL,
	"original_filename" varchar NOT NULL,
	"s3_key" varchar NOT NULL,
	"bucket_name" varchar NOT NULL,
	"s3_version_id" varchar,
	"content_type" varchar,
	"size_bytes" varchar,
	"public_url" varchar,
	"metadata" jsonb DEFAULT '{}'::jsonb,
	"uploaded_by_user" uuid,
	"uploaded_by_admin" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "veriff_decision" (
	"session_id" uuid NOT NULL,
	"pep_sanction_data" jsonb,
	"decision_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"action_code" varchar(255),
	"action_title" varchar(255),
	"action_message" varchar(255),
	"action_button_text" varchar(255),
	"action_icon_slug" varchar(255)
);
--> statement-breakpoint
CREATE TABLE "veriff_session" (
	"session_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"document_type" "document_type",
	"event_data" jsonb,
	"front_url" varchar(255),
	"back_url" varchar(255),
	"selfie_url" varchar(255),
	"front_recording_url" varchar(255),
	"back_recording_url" varchar(255),
	"selfie_recording_url" varchar(255),
	"front_recording_file_id" uuid,
	"back_recording_file_id" uuid,
	"selfie_recording_file_id" uuid,
	"front_file_id" uuid,
	"back_file_id" uuid,
	"selfie_file_id" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "ccds" ALTER COLUMN "id" SET DEFAULT gen_random_uuid();--> statement-breakpoint
ALTER TABLE "veriff_decision" ADD CONSTRAINT "veriff_decision_session_id_veriff_session_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."veriff_session"("session_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_front_recording_file_id_s3_files_id_fk" FOREIGN KEY ("front_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_back_recording_file_id_s3_files_id_fk" FOREIGN KEY ("back_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_selfie_recording_file_id_s3_files_id_fk" FOREIGN KEY ("selfie_recording_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_front_file_id_s3_files_id_fk" FOREIGN KEY ("front_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_back_file_id_s3_files_id_fk" FOREIGN KEY ("back_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_selfie_file_id_s3_files_id_fk" FOREIGN KEY ("selfie_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_s3_files_uploaded_by_user" ON "s3_files" USING btree ("uploaded_by_user");--> statement-breakpoint
CREATE INDEX "idx_s3_files_uploaded_by_admin" ON "s3_files" USING btree ("uploaded_by_admin");--> statement-breakpoint
CREATE INDEX "idx_s3_files_s3_key" ON "s3_files" USING btree ("s3_key");--> statement-breakpoint
CREATE INDEX "idx_s3_files_bucket_name" ON "s3_files" USING btree ("bucket_name");--> statement-breakpoint
CREATE INDEX "idx_s3_files_content_type" ON "s3_files" USING btree ("content_type");--> statement-breakpoint
CREATE INDEX "veriff_session_user_id_idx" ON "veriff_session" USING btree ("user_id");