CREATE TABLE "heart_beat_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"booking_id" uuid,
	"temp_held_seat_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "temp_held_seats" (
	"id" uuid PRIMARY KEY NOT NULL,
	"person_booking_unit_id" uuid,
	"pet_booking_unit_id" uuid,
	"seat_no_held" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" DROP CONSTRAINT "item_consumption_transactions_person_booking_unit_id_person_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" DROP CONSTRAINT "item_consumption_transactions_pet_booking_unit_id_pet_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" ADD CONSTRAINT "heart_beat_sessions_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" ADD CONSTRAINT "heart_beat_sessions_temp_held_seat_id_temp_held_seats_id_fk" FOREIGN KEY ("temp_held_seat_id") REFERENCES "public"."temp_held_seats"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD CONSTRAINT "temp_held_seats_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD CONSTRAINT "temp_held_seats_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "heart_beat_sessions_booking_id_idx" ON "heart_beat_sessions" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "heart_beat_sessions_temp_held_seat_id_idx" ON "heart_beat_sessions" USING btree ("temp_held_seat_id");--> statement-breakpoint
CREATE INDEX "temp_held_seats_person_booking_unit_id_idx" ON "temp_held_seats" USING btree ("person_booking_unit_id");--> statement-breakpoint
CREATE INDEX "temp_held_seats_pet_booking_unit_id_idx" ON "temp_held_seats" USING btree ("pet_booking_unit_id");--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD CONSTRAINT "item_consumption_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;