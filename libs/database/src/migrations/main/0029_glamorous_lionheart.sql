ALTER TABLE "user_referrals" ALTER COLUMN "referral_url" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "user_referrals" ALTER COLUMN "url_expiry" SET NOT NULL;--> statement-breakpoint
ALTER TABLE "user_referrals" ALTER COLUMN "referee_redeemed" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_referrals" ALTER COLUMN "referee_redeemed" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_referrals" ALTER COLUMN "referer_redeemed" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_referrals" ALTER COLUMN "referer_redeemed" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_referrals" ADD COLUMN "referee_name" varchar(255) NOT NULL;--> statement-breakpoint
ALTER TABLE "user_referrals" ADD COLUMN "referee_awarded" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "user_referrals" ADD COLUMN "referer_awarded" boolean DEFAULT false;