ALTER TYPE "public"."item_type" ADD VALUE 'GIVEAWAY_1';--> statement-breakpoint
ALTER TYPE "public"."item_type" ADD VALUE 'GIVEAWAY_2';--> statement-breakpoint
ALTER TYPE "public"."item_type" ADD VALUE 'GIVEAWAY_3';--> statement-breakpoint
ALTER TYPE "public"."item_type" ADD VALUE 'GIVEAWAY_4';--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP CONSTRAINT "penalty_transactions_booking_id_bookings_id_fk";
--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD COLUMN "person_booking_unit_id" uuid;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD COLUMN "pet_booking_unit_id" uuid;--> statement-breakpoint
ALTER TABLE "role_feature_access" ADD COLUMN "created_at" timestamp with time zone DEFAULT now();--> statement-breakpoint
ALTER TABLE "role_feature_access" ADD COLUMN "modified_at" timestamp with time zone DEFAULT now();--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP COLUMN "booking_id";