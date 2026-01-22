ALTER TABLE "complementary_transactions" ADD COLUMN "admin_notes" text;--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" ADD COLUMN "admin_notes" text;--> statement-breakpoint
ALTER TABLE "transaction_approvals" DROP COLUMN "requester_notes";