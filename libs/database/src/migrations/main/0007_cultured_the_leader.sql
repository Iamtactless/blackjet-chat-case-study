CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
DROP INDEX "user_logged_information_user_id_idx";--> statement-breakpoint
DROP INDEX "user_memberships_user_id_idx";--> statement-breakpoint
DROP INDEX "user_memberships_ended_at_idx";--> statement-breakpoint
ALTER TABLE "allowed_payment_countries" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "payment_gateway_percentages" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "payment_gateway_percentages" ALTER COLUMN "payment_gateway_id" SET DATA TYPE uuid;--> statement-breakpoint
ALTER TABLE "payment_gateways" ALTER COLUMN "id" SET DATA TYPE uuid;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "membership_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "price" numeric(10, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "next_renewal_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "next_award_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "activation_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD CONSTRAINT "user_memberships_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_logged_info_user_id_idx" ON "user_logged_information" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_membership_user_id_idx" ON "user_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_membership_ended_at_idx" ON "user_memberships" USING btree ("ended_at") WHERE "user_memberships"."ended_at" IS NULL;