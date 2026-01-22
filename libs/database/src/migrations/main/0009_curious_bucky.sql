CREATE TYPE "public"."refund_status" AS ENUM('INITIATED', 'PENDING', 'REFUNDED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."refunded_type" AS ENUM('PRORATED', 'PARTIAL_REFUND', 'FULL_REFUND', 'CUSTOM');--> statement-breakpoint
CREATE TYPE "public"."item_type" AS ENUM('OTIF', 'GUEST_PASS', 'GUEST_PASS_2', 'GUEST_PASS_4', 'GUEST_PASS_6', 'GUEST_PASS_8', 'GUEST_PASS_10', 'GUEST_PASS_12', 'PET_PASS', 'RESET_VOUCHER', 'GIFT_CARD_1', 'GIFT_CARD_2', 'GIFT_CARD_3', 'GIFT_CARD_4', 'GIFT_CARD_5', 'GIFT_CARD_6', 'GIFT_CARD_7', 'GIFT_CARD_8', 'GIFT_CARD_9', 'GIFT_CARD_10', 'GIFT_CARD_11', 'GIFT_CARD_12');--> statement-breakpoint
CREATE TABLE "awards_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"quantity" integer NOT NULL,
	"item_id" "item_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_transactions_refund_details" (
	"id" uuid PRIMARY KEY NOT NULL,
	"refunded_from_financial_transactions_id" uuid,
	"refund_status" "refund_status",
	"refunded_type" "refunded_type",
	"effective_end_date" timestamp with time zone,
	"refund_without_removal" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "financial_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" varchar(255),
	"quantity" integer,
	"amount" numeric(10, 2) NOT NULL,
	"item_id" "item_type",
	"membership_id" uuid,
	"user_card_id" uuid,
	"payment_gateway_id" uuid,
	"invoice_number" varchar(255) NOT NULL,
	"invoice_url" varchar(255) NOT NULL,
	"standard_price_at_purchase" numeric(10, 2),
	"refund_details_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "item_consumption_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"quantity" integer NOT NULL,
	"item_consumed_id" "item_type" NOT NULL,
	"booking_id" uuid,
	"item_added_id" "item_type",
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "membership_activiations_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"activation_date" date NOT NULL
);
--> statement-breakpoint
CREATE TABLE "penalty_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"item_in_penality_id" "item_type" NOT NULL,
	"booking_id" uuid,
	"reset_voucher_quantity_consumed" integer,
	"reversed_from_penalty_transaction_id" uuid DEFAULT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pet_liability_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"pet_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "transactions" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_memberships" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "awards_transactions" ADD CONSTRAINT "awards_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "awards_transactions" ADD CONSTRAINT "awards_transactions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" ADD CONSTRAINT "financial_transactions_refund_details_refunded_from_financial_transactions_id_financial_transactions_id_fk" FOREIGN KEY ("refunded_from_financial_transactions_id") REFERENCES "public"."financial_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_user_card_id_user_cards_id_fk" FOREIGN KEY ("user_card_id") REFERENCES "public"."user_cards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_payment_gateway_id_payment_gateways_id_fk" FOREIGN KEY ("payment_gateway_id") REFERENCES "public"."payment_gateways"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "financial_transactions" ADD CONSTRAINT "financial_transactions_refund_details_id_financial_transactions_refund_details_id_fk" FOREIGN KEY ("refund_details_id") REFERENCES "public"."financial_transactions_refund_details"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_item_consumed_id_items_id_fk" FOREIGN KEY ("item_consumed_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_item_added_id_items_id_fk" FOREIGN KEY ("item_added_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "membership_activiations_transactions" ADD CONSTRAINT "membership_activiations_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_item_in_penality_id_items_id_fk" FOREIGN KEY ("item_in_penality_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_liability_transactions" ADD CONSTRAINT "pet_liability_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_liability_transactions" ADD CONSTRAINT "pet_liability_transactions_pet_id_user_pets_id_fk" FOREIGN KEY ("pet_id") REFERENCES "public"."user_pets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "awards_transactions_transaction_id_idx" ON "awards_transactions" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "financial_transactions_refund_details_refunded_from_financial_transactions_id_idx" ON "financial_transactions_refund_details" USING btree ("refunded_from_financial_transactions_id");--> statement-breakpoint
CREATE INDEX "financial_transactions_transaction_id_idx" ON "financial_transactions" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "item_consumption_transactions_transaction_id_idx" ON "item_consumption_transactions" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "penalty_transactions_transaction_id_idx" ON "penalty_transactions" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "pet_liability_transactions_transaction_id_idx" ON "pet_liability_transactions" USING btree ("transaction_id");