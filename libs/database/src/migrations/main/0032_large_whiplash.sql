CREATE TABLE "customer_service_signatures" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"signature" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "customer_service_signatures" ADD CONSTRAINT "customer_service_signatures_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "customer_service_signatures_admin_id_idx" ON "customer_service_signatures" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "customer_service_signatures_deleted_at_idx" ON "customer_service_signatures" USING btree ("deleted_at") WHERE "customer_service_signatures"."deleted_at" IS NULL;