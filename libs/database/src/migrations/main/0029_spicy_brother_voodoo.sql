CREATE TABLE "app_variables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"value" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_variables_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "member_failed_financial_transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"quantity" integer,
	"amount" numeric(10, 2) NOT NULL,
	"item_id" "item_type",
	"membership_id" uuid,
	"user_card_id" uuid,
	"payment_gateway_id" uuid,
	"standard_price_at_purchase" numeric(10, 2),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "member_failed_financial_transactions" ADD CONSTRAINT "member_failed_financial_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_failed_financial_transactions" ADD CONSTRAINT "member_failed_financial_transactions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_failed_financial_transactions" ADD CONSTRAINT "member_failed_financial_transactions_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_failed_financial_transactions" ADD CONSTRAINT "member_failed_financial_transactions_user_card_id_user_cards_id_fk" FOREIGN KEY ("user_card_id") REFERENCES "public"."user_cards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "member_failed_financial_transactions" ADD CONSTRAINT "member_failed_financial_transactions_payment_gateway_id_payment_gateways_id_fk" FOREIGN KEY ("payment_gateway_id") REFERENCES "public"."payment_gateways"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_failed_financial_transactions_transaction_id_idx" ON "member_failed_financial_transactions" USING btree ("transaction_id");