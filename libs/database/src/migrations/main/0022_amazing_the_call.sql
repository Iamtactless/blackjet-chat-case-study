ALTER TABLE "item_consumption_transactions" DROP CONSTRAINT "item_consumption_transactions_booking_id_bookings_id_fk";
--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "created_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "created_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "modified_at" SET DATA TYPE timestamp with time zone;--> statement-breakpoint
ALTER TABLE "guest_invites" ALTER COLUMN "modified_at" SET DEFAULT now();--> statement-breakpoint
ALTER TABLE "person_booking_units" ALTER COLUMN "seat_no" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "guest_user_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "invite_url" varchar;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD COLUMN "url_redeemed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD COLUMN "person_booking_unit_id" uuid;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD COLUMN "pet_booking_unit_id" uuid;--> statement-breakpoint
ALTER TABLE "guest_invites" ADD CONSTRAINT "guest_invites_guest_user_id_users_id_fk" FOREIGN KEY ("guest_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "guest_invites_url_redeemed_at_index" ON "guest_invites" USING btree ("url_redeemed_at");--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" DROP COLUMN "booking_id";