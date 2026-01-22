ALTER TABLE "message_attachments" ADD COLUMN "s3_file_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD COLUMN "thumbnail_s3_file_id" uuid;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_s3_file_id_s3_files_id_fk" FOREIGN KEY ("s3_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_thumbnail_s3_file_id_s3_files_id_fk" FOREIGN KEY ("thumbnail_s3_file_id") REFERENCES "public"."s3_files"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_attachments" DROP COLUMN "file_name";--> statement-breakpoint
ALTER TABLE "message_attachments" DROP COLUMN "file_type";--> statement-breakpoint
ALTER TABLE "message_attachments" DROP COLUMN "file_size";--> statement-breakpoint
ALTER TABLE "message_attachments" DROP COLUMN "file_url";--> statement-breakpoint
ALTER TABLE "message_attachments" DROP COLUMN "thumbnail_url";