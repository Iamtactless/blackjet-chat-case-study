DROP INDEX "uk_session_participants_session_admin";--> statement-breakpoint
DROP INDEX "uk_session_participants_public_user_identifier";--> statement-breakpoint
CREATE UNIQUE INDEX "uk_session_participants_session_public" ON "session_participants" USING btree ("session_id","public_user_identifier") WHERE "session_participants"."public_user_identifier" IS NOT NULL;--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "is_typing";