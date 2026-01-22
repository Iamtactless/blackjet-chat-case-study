ALTER TABLE "billing_address" RENAME TO "address";--> statement-breakpoint
ALTER TABLE "ccds" DROP CONSTRAINT "ccds_billing_address_id_billing_address_id_fk";
--> statement-breakpoint
ALTER TABLE "ccds" ADD CONSTRAINT "ccds_billing_address_id_address_id_fk" FOREIGN KEY ("billing_address_id") REFERENCES "public"."address"("id") ON DELETE no action ON UPDATE no action;