ALTER TABLE "user_invoice_emails" DROP CONSTRAINT "user_invoice_emails_user_id_users_id_fk";
--> statement-breakpoint
ALTER TABLE "user_invoice_emails" ADD CONSTRAINT "user_invoice_emails_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_invoice_emails" ADD CONSTRAINT "user_invoice_emails_user_id_email_unique" UNIQUE("user_id","email");