CREATE TYPE "public"."item_type" AS ENUM('OTIF', 'GUEST_PASS', 'GUEST_PASS_2', 'GUEST_PASS_4', 'GUEST_PASS_6', 'GUEST_PASS_8', 'GUEST_PASS_10', 'GUEST_PASS_12', 'PET_PASS', 'RESET_VOUCHER', 'GIFT_CARD_1', 'GIFT_CARD_2', 'GIFT_CARD_3', 'GIFT_CARD_4', 'GIFT_CARD_5', 'GIFT_CARD_6', 'GIFT_CARD_7', 'GIFT_CARD_8', 'GIFT_CARD_9', 'GIFT_CARD_10', 'GIFT_CARD_11', 'GIFT_CARD_12');--> statement-breakpoint
CREATE TYPE "public"."pricing_type" AS ENUM('DIRECT', 'ADD_ON');--> statement-breakpoint
CREATE TABLE "discount_groups" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"alias_name" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "discounts" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"membership_id" uuid,
	"item_id" "item_type",
	"discount_group_id" uuid,
	"discounted_price" numeric(10, 2),
	"start_at" timestamp with time zone NOT NULL,
	"end_at" timestamp with time zone,
	"has_indefinite_seats" boolean DEFAULT false,
	"total_seats" integer,
	"used_seats" integer,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "items" (
	"type" "item_type" PRIMARY KEY NOT NULL,
	"name" text,
	"units_per_item" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "mongodb_membership_mapping" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"membership_id" uuid,
	"mongodb_membership_id" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "plan_cards_cms" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"card_type" varchar(255),
	"effective_date" timestamp with time zone NOT NULL,
	"content" jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "product_pricing" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"effective_date" timestamp with time zone NOT NULL,
	"membership_id" uuid,
	"item_id" "item_type",
	"pricing_type" "pricing_type" NOT NULL,
	"pricing" numeric(10, 2) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone DEFAULT NULL,
	CONSTRAINT "membership_item_constraint" CHECK (("product_pricing"."membership_id" IS NULL) <> ("product_pricing"."item_id" IS NULL))
);
--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "price" numeric(10, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "next_renewal_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "next_award_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "activation_date" timestamp with time zone NOT NULL;--> statement-breakpoint
ALTER TABLE "discounts" ADD CONSTRAINT "discounts_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "discounts" ADD CONSTRAINT "discounts_discount_group_id_discount_groups_id_fk" FOREIGN KEY ("discount_group_id") REFERENCES "public"."discount_groups"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "product_pricing" ADD CONSTRAINT "product_pricing_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "discount_groups_deleted_at_idx" ON "discount_groups" USING btree ("deleted_at") WHERE "discount_groups"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "discounts_membership_id_idx" ON "discounts" USING btree ("membership_id") WHERE "discounts"."membership_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "discounts_item_id_idx" ON "discounts" USING btree ("item_id") WHERE "discounts"."item_id" IS NOT NULL;--> statement-breakpoint
CREATE INDEX "discounts_start_at_idx" ON "discounts" USING btree ("start_at");--> statement-breakpoint
CREATE INDEX "discounts_admin_disabled_at_idx" ON "discounts" USING btree ("admin_disabled_at");--> statement-breakpoint
CREATE INDEX "discounts_end_at_idx" ON "discounts" USING btree ("end_at") WHERE "discounts"."end_at" IS NULL;--> statement-breakpoint
CREATE INDEX "discounts_deleted_at_idx" ON "discounts" USING btree ("deleted_at") WHERE "discounts"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "plan_cards_cms_effective_date_idx" ON "plan_cards_cms" USING btree ("effective_date");--> statement-breakpoint
CREATE INDEX "plan_cards_cms_deleted_at_idx" ON "plan_cards_cms" USING btree ("deleted_at") WHERE "plan_cards_cms"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "item_id_idx" ON "product_pricing" USING btree ("item_id") WHERE "product_pricing"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "effective_date_idx" ON "product_pricing" USING btree ("effective_date") WHERE "product_pricing"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "deleted_at_idx" ON "product_pricing" USING btree ("deleted_at") WHERE "product_pricing"."deleted_at" IS NULL;