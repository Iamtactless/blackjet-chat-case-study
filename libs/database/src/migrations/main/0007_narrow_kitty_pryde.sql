CREATE TYPE "public"."person_booking_unit_status" AS ENUM('BOOKING_IN_PROGRESS', 'INVITED', 'PENDING', 'OBJECTED', 'CONFIRMED');--> statement-breakpoint
CREATE TYPE "public"."pet_booking_unit_status" AS ENUM('BOOKING_IN_PROGRESS', 'INVITED', 'PENDING', 'OBJECTED', 'CONFIRMED');--> statement-breakpoint
CREATE TABLE "person_booking_units" (
	"id" uuid PRIMARY KEY NOT NULL,
	"booking_id" uuid NOT NULL,
	"flight_id" uuid NOT NULL,
	"passenger_id" uuid NOT NULL,
	"seat_no" integer NOT NULL,
	"has_watched_safety_video" boolean DEFAULT false,
	"user_cancelled_at" timestamp with time zone,
	"penalty_reset_at" timestamp with time zone,
	"status" "person_booking_unit_status" DEFAULT 'BOOKING_IN_PROGRESS',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pet_booking_units" (
	"id" uuid PRIMARY KEY NOT NULL,
	"booking_id" uuid NOT NULL,
	"flight_id" uuid NOT NULL,
	"pet_passenger_1_id" uuid NOT NULL,
	"pet_passenger_2_id" uuid,
	"seat_no" integer NOT NULL,
	"user_cancelled_at" timestamp with time zone,
	"penalty_reset_at" timestamp with time zone,
	"status" "pet_booking_unit_status" DEFAULT 'BOOKING_IN_PROGRESS',
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "bookings" ADD COLUMN "member_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "person_booking_units" ADD CONSTRAINT "person_booking_units_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_booking_units" ADD CONSTRAINT "person_booking_units_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "person_booking_units" ADD CONSTRAINT "person_booking_units_passenger_id_users_id_fk" FOREIGN KEY ("passenger_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_booking_units" ADD CONSTRAINT "pet_booking_units_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_booking_units" ADD CONSTRAINT "pet_booking_units_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_booking_units" ADD CONSTRAINT "pet_booking_units_pet_passenger_1_id_user_pets_id_fk" FOREIGN KEY ("pet_passenger_1_id") REFERENCES "public"."user_pets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "pet_booking_units" ADD CONSTRAINT "pet_booking_units_pet_passenger_2_id_user_pets_id_fk" FOREIGN KEY ("pet_passenger_2_id") REFERENCES "public"."user_pets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "person_booking_units_flight_seat_unique" ON "person_booking_units" USING btree ("flight_id","seat_no");--> statement-breakpoint
CREATE INDEX "person_booking_units_booking_id_idx" ON "person_booking_units" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "person_booking_units_flight_id_idx" ON "person_booking_units" USING btree ("flight_id");--> statement-breakpoint
CREATE UNIQUE INDEX "pet_booking_units_flight_seat_unique" ON "pet_booking_units" USING btree ("flight_id","seat_no");--> statement-breakpoint
CREATE INDEX "pet_booking_units_booking_id_idx" ON "pet_booking_units" USING btree ("booking_id");--> statement-breakpoint
CREATE INDEX "pet_booking_units_flight_id_idx" ON "pet_booking_units" USING btree ("flight_id");--> statement-breakpoint
ALTER TABLE "bookings" ADD CONSTRAINT "bookings_member_id_users_id_fk" FOREIGN KEY ("member_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "bookings" DROP COLUMN "notes";