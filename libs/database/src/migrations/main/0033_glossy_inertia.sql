DROP INDEX "person_booking_units_flight_seat_unique";--> statement-breakpoint
DROP INDEX "pet_booking_units_flight_seat_unique";--> statement-breakpoint
CREATE UNIQUE INDEX "person_booking_units_flight_seat_unique" ON "person_booking_units" USING btree ("flight_id","seat_no") WHERE "person_booking_units"."user_cancelled_at" IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX "pet_booking_units_flight_seat_unique" ON "pet_booking_units" USING btree ("flight_id","seat_no") WHERE "pet_booking_units"."user_cancelled_at" IS NULL;