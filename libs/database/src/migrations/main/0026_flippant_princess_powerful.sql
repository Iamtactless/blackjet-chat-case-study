CREATE TABLE "processed_resuable_booking" (
	"id" uuid PRIMARY KEY NOT NULL,
	"flight_id" uuid NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "user_membership_addons" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_memberships" uuid NOT NULL,
	"price" numeric(10, 2) NOT NULL,
	"purchased_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "processed_resuable_booking" ADD CONSTRAINT "processed_resuable_booking_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_membership_addons" ADD CONSTRAINT "user_membership_addons_user_memberships_user_memberships_id_fk" FOREIGN KEY ("user_memberships") REFERENCES "public"."user_memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "user_membership_addons_user_memberships_idx" ON "user_membership_addons" USING btree ("user_memberships");--> statement-breakpoint
CREATE INDEX "user_membership_addons_ended_at_idx" ON "user_membership_addons" USING btree ("ended_at") WHERE "user_membership_addons"."ended_at" IS NULL;