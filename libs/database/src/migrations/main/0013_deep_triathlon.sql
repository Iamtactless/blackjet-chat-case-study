ALTER TABLE "guest_invites" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "modified_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "modified_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "guest_user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "invite_url" varchar;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "url_redeemed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD CONSTRAINT "guest_invites_guest_user_id_users_id_fk" FOREIGN KEY ("guest_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guest_invites_url_redeemed_at_index" ON "guest_invites" USING btree ("url_redeemed_at");