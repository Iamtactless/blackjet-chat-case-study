ALTER TABLE "message_read_receipts" ALTER COLUMN "public_user_identifier" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "messages" ALTER COLUMN "public_user_identifier" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "public_user_name" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "sessions" ALTER COLUMN "public_user_identifier" SET DATA TYPE varchar(255);