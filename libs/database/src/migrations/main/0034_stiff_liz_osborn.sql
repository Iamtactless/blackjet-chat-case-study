ALTER TABLE "user_membership_addons" RENAME COLUMN "user_memberships" TO "user_membership_id";--> statement-breakpoint
ALTER TABLE "user_membership_addons" DROP CONSTRAINT "user_membership_addons_user_memberships_user_memberships_id_fk";
--> statement-breakpoint
DROP INDEX "user_membership_addons_user_memberships_idx";--> statement-breakpoint
ALTER TABLE "user_membership_addons" ADD CONSTRAINT "user_membership_addons_user_membership_id_user_memberships_id_fk" FOREIGN KEY ("user_membership_id") REFERENCES "public"."user_memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "user_membership_one_active_per_user_idx" ON "user_memberships" USING btree ("user_id") WHERE "user_memberships"."ended_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_membership_addons_user_memberships_idx" ON "user_membership_addons" USING btree ("user_membership_id");