CREATE TYPE "public"."phase" AS ENUM('PREORDER', 'NORMAL');--> statement-breakpoint
CREATE TYPE "public"."agreement_type" AS ENUM('TERMS_OF_USE', 'REFERRAL_TERMS_AND_CONDITIONS', 'MEMBERSHIP_AGREEMENT', 'CONDITIONS_OF_CARRIAGE');--> statement-breakpoint
CREATE TYPE "public"."display_preferences" AS ENUM('DEFAULT', 'DARK', 'LIGHT');--> statement-breakpoint
CREATE TABLE "current_phase" (
	"id" "phase" PRIMARY KEY NOT NULL,
	"allow_all_to_activate_membership" boolean DEFAULT false,
	"is_preorder_early_access" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "hellozai_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"financial_transaction_id" uuid NOT NULL,
	"hellozai_transaction_id" varchar,
	"hellozai_data" json,
	"hellozai_status_code" varchar(50),
	"hellozai_payment_status" varchar(50),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_invoice_emails" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"email" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_legal_agreements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"agreement_type" "agreement_type" NOT NULL,
	"agreed_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_preferences" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"push_notifications" boolean DEFAULT false,
	"location_feature" boolean DEFAULT false,
	"sync_flight_with_calendar" boolean DEFAULT false,
	"automatic_invoice_to_email" boolean DEFAULT true,
	"display_preferences" "display_preferences" DEFAULT 'DEFAULT',
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "hellozai_logs" ADD CONSTRAINT "hellozai_logs_financial_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("financial_transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_invoice_emails" ADD CONSTRAINT "user_invoice_emails_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_legal_agreements" ADD CONSTRAINT "user_legal_agreements_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_preferences" ADD CONSTRAINT "user_preferences_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "current_phase_deleted_at_idx" ON "current_phase" USING btree ("deleted_at") WHERE "current_phase"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "hellozai_logs_financial_transaction_id_idx" ON "hellozai_logs" USING btree ("financial_transaction_id");--> statement-breakpoint
CREATE INDEX "user_invoice_emails_user_id_idx" ON "user_invoice_emails" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_invoice_emails_deleted_at_idx" ON "user_invoice_emails" USING btree ("deleted_at") WHERE "user_invoice_emails"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_preferences_user_id_idx" ON "user_preferences" USING btree ("user_id");