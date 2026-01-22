CREATE TABLE "user_referrals" (
	"id" uuid PRIMARY KEY NOT NULL,
	"referee_id" uuid,
	"referer_id" uuid NOT NULL,
	"referral_url" varchar(255),
	"url_expiry" timestamp with time zone,
	"is_referral_success" boolean DEFAULT false,
	"referee_redeemed" boolean DEFAULT false,
	"referer_redeemed" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_referrals" ADD CONSTRAINT "user_referrals_referee_id_users_id_fk" FOREIGN KEY ("referee_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_referrals" ADD CONSTRAINT "user_referrals_referer_id_users_id_fk" FOREIGN KEY ("referer_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_referrals_referee_id_idx" ON "user_referrals" USING btree ("referee_id");--> statement-breakpoint
CREATE INDEX "user_referrals_referer_id_idx" ON "user_referrals" USING btree ("referer_id");