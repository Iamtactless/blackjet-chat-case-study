ALTER TABLE "user_invoice_emails" DROP CONSTRAINT "user_invoice_emails_user_id_email_unique";--> statement-breakpoint
DROP INDEX "user_invoice_emails_user_id_idx";--> statement-breakpoint
ALTER TABLE "plan_cards_cms" ADD COLUMN "membership_id" uuid;--> statement-breakpoint
ALTER TABLE "user_invoice_emails" ADD COLUMN "order" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "plan_cards_cms" ADD CONSTRAINT "plan_cards_cms_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_invoice_emails" ADD CONSTRAINT "user_invoice_emails_user_id_email_deleted_at_unique" UNIQUE NULLS NOT DISTINCT("user_id","email","deleted_at");