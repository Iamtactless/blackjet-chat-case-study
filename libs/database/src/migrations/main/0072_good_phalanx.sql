ALTER TABLE "message_read_receipts" DROP CONSTRAINT "uk_message_read_receipts_message_user";--> statement-breakpoint
ALTER TABLE "message_read_receipts" DROP CONSTRAINT "uk_message_read_receipts_message_admin";--> statement-breakpoint
ALTER TABLE "message_read_receipts" DROP CONSTRAINT "uk_message_read_receipts_message_public";--> statement-breakpoint
CREATE INDEX "idx_message_read_receipts_user_id" ON "message_read_receipts" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_message_read_receipts_admin_id" ON "message_read_receipts" USING btree ("admin_id");--> statement-breakpoint
CREATE UNIQUE INDEX "uk_message_read_receipts_message_user" ON "message_read_receipts" USING btree ("message_id","user_id") WHERE "message_read_receipts"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_message_read_receipts_message_admin" ON "message_read_receipts" USING btree ("message_id","admin_id") WHERE "message_read_receipts"."admin_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_message_read_receipts_message_public" ON "message_read_receipts" USING btree ("message_id","public_user_identifier") WHERE "message_read_receipts"."public_user_identifier" IS NOT NULL;