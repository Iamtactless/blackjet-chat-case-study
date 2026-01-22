CREATE TABLE "payload_cms"."identity_verification_response_icon" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar NOT NULL,
	"asset_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
DROP TABLE "veriff_decision" CASCADE;--> statement-breakpoint
DROP TABLE "veriff_session" CASCADE;--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_asset_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_created_at_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "identity_verification_response_icon_updated_at_idx" ON "payload_cms"."identity_verification_response_icon" USING btree ("updated_at");--> statement-breakpoint
DROP TYPE "public"."document_type";