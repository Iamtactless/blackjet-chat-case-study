ALTER TABLE "user_memberships" ALTER COLUMN "next_renewal_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ALTER COLUMN "next_award_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "terminated_during_preorder" boolean DEFAULT false NOT NULL;