ALTER TABLE "session_participants" DROP CONSTRAINT "uk_session_participants_session_user";--> statement-breakpoint
ALTER TABLE "session_participants" DROP CONSTRAINT "uk_session_participants_session_admin";--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ALTER COLUMN "item_consumed_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD COLUMN "reversed_from_item_consumption_transaction_id" uuid DEFAULT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_session_user" ON "session_participants" USING btree ("session_id","user_id") WHERE "session_participants"."user_id" IS NOT NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_session_admin" ON "session_participants" USING btree ("session_id","admin_id") WHERE "session_participants"."admin_id" IS NOT NULL;