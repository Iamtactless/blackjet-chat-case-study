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
ALTER TABLE "sessions" ADD COLUMN "admin_last_activity_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "admin_inactivity_reassigned_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "sessions" ADD COLUMN "admin_disconnected_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD COLUMN "cookie" varchar;--> statement-breakpoint
ALTER TABLE "s3_files" ADD CONSTRAINT "s3_files_uploaded_by_user_users_id_fk" FOREIGN KEY ("uploaded_by_user") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "s3_files" ADD CONSTRAINT "s3_files_uploaded_by_admin_admins_id_fk" FOREIGN KEY ("uploaded_by_admin") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_s3_files_uploaded_by_user" ON "s3_files" USING btree ("uploaded_by_user");--> statement-breakpoint
CREATE INDEX "idx_s3_files_uploaded_by_admin" ON "s3_files" USING btree ("uploaded_by_admin");--> statement-breakpoint
CREATE INDEX "idx_s3_files_s3_key" ON "s3_files" USING btree ("s3_key");--> statement-breakpoint
CREATE INDEX "idx_s3_files_bucket_name" ON "s3_files" USING btree ("bucket_name");--> statement-breakpoint
CREATE INDEX "idx_s3_files_content_type" ON "s3_files" USING btree ("content_type");