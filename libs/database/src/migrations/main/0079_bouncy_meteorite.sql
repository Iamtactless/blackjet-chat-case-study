CREATE TYPE "public"."shortcode_type" AS ENUM('static', 'dynamic');--> statement-breakpoint
CREATE TABLE "sms_templates" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"template" text NOT NULL,
	"description" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone,
	CONSTRAINT "sms_templates_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" DROP CONSTRAINT "heart_beat_sessions_booking_id_bookings_id_fk";
--> statement-breakpoint
DROP INDEX "heart_beat_sessions_booking_id_idx";--> statement-breakpoint
ALTER TABLE "shortcodes" ADD COLUMN "type" "shortcode_type" DEFAULT 'dynamic' NOT NULL;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD COLUMN "flight_id" uuid NOT NULL;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD CONSTRAINT "temp_held_seats_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "temp_held_seats_flight_seat_unique" ON "temp_held_seats" USING btree ("flight_id","seat_no_held");--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" DROP COLUMN "booking_id";