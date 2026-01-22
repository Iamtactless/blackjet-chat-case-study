ALTER TABLE "item_consumption_transactions" DROP CONSTRAINT "item_consumption_transactions_person_booking_unit_id_person_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" DROP CONSTRAINT "item_consumption_transactions_pet_booking_unit_id_pet_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;