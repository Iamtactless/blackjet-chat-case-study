CREATE TABLE "bank_accounts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"hellozai_bank_account_id" varchar NOT NULL,
	"hellozai_default_bank_account" boolean DEFAULT false,
	"bank_name" varchar NOT NULL,
	"account_name" varchar NOT NULL,
	"routing_number" varchar,
	"account_number" varchar NOT NULL,
	"account_type" varchar DEFAULT 'Savings',
	"holder_type" varchar DEFAULT 'Business',
	"country" varchar DEFAULT 'Australia',
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone DEFAULT NULL
);
--> statement-breakpoint
ALTER TABLE "bank_accounts" ADD CONSTRAINT "bank_accounts_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "bank_accounts_admin_id_idx" ON "bank_accounts" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "bank_accounts_account_number_idx" ON "bank_accounts" USING btree ("account_number");--> statement-breakpoint
CREATE INDEX "bank_accounts_bank_name_idx" ON "bank_accounts" USING btree ("bank_name");