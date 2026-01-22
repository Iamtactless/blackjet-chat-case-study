ALTER TYPE "public"."transaction_type" ADD VALUE 'MEMBERSHIP_FAILED_FINANCIAL';--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" ADD COLUMN "membership_first_timer_status_intact" boolean DEFAULT false;--> statement-breakpoint
ALTER TABLE "users" ADD COLUMN "is_first_timer" boolean DEFAULT false;