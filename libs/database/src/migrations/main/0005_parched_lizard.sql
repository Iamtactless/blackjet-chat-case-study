CREATE TYPE "public"."flight_status" AS ENUM('SCHEDULED', 'CANCELLED', 'DELAYED', 'DEPARTED', 'ENROUTE', 'ARRIVED');--> statement-breakpoint
CREATE TABLE "actual_flight_times" (
	"id" uuid PRIMARY KEY NOT NULL,
	"flight_id" uuid NOT NULL,
	"time_out" timestamp with time zone NOT NULL,
	"time_off" timestamp with time zone NOT NULL,
	"time_on" timestamp with time zone NOT NULL,
	"time_in" timestamp with time zone NOT NULL,
	"block_time" integer NOT NULL,
	"flight_time" integer NOT NULL,
	"tach_start" integer NOT NULL,
	"tach_end" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "aircrafts" (
	"id" integer PRIMARY KEY NOT NULL,
	"tail_number" varchar(6) NOT NULL,
	"icao_type_designator" varchar(100) NOT NULL,
	"serial_number" varchar(100) NOT NULL,
	"tach_time" double precision NOT NULL,
	"ttis" double precision NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "airports" (
	"identifier" varchar(6) PRIMARY KEY NOT NULL,
	"iata" varchar(3) NOT NULL,
	"display_name" varchar(100) NOT NULL,
	"official_name" varchar(255) NOT NULL,
	"street_address" varchar(255) NOT NULL,
	"city" varchar(100) NOT NULL,
	"state" varchar(100) NOT NULL,
	"country" varchar(100) NOT NULL,
	"latitude" double precision NOT NULL,
	"longitude" double precision NOT NULL,
	"phone" varchar(32),
	"airport_timezone" varchar(100) NOT NULL,
	"app_airport_image_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flight_delays_updated_times" (
	"id" uuid PRIMARY KEY NOT NULL,
	"flight_id" uuid NOT NULL,
	"etd" timestamp with time zone NOT NULL,
	"eta" timestamp with time zone NOT NULL,
	"ete" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "flights" (
	"id" uuid PRIMARY KEY NOT NULL,
	"flight_number" varchar(100),
	"pic" uuid NOT NULL,
	"sic" uuid NOT NULL,
	"aircraft_id" integer NOT NULL,
	"departure_airport_id" varchar(6) NOT NULL,
	"arrival_airport_id" varchar(6) NOT NULL,
	"etd" timestamp with time zone NOT NULL,
	"eta" timestamp with time zone NOT NULL,
	"ete" integer NOT NULL,
	"pet_on_board" boolean DEFAULT false,
	"status" "flight_status" DEFAULT 'SCHEDULED',
	"is_preorder_early_access_only" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "pilots" (
	"id" uuid PRIMARY KEY NOT NULL,
	"first_name" varchar(64),
	"middle_name" varchar(64),
	"last_name" varchar(64),
	"full_legal_name" varchar(128),
	"preferred_name" varchar(64),
	"rank" varchar(50),
	"seniority" integer,
	"reserve_status" varchar(150),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "actual_flight_times" ADD CONSTRAINT "actual_flight_times_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flight_delays_updated_times" ADD CONSTRAINT "flight_delays_updated_times_flight_id_flights_id_fk" FOREIGN KEY ("flight_id") REFERENCES "public"."flights"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flights" ADD CONSTRAINT "flights_pic_pilots_id_fk" FOREIGN KEY ("pic") REFERENCES "public"."pilots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flights" ADD CONSTRAINT "flights_sic_pilots_id_fk" FOREIGN KEY ("sic") REFERENCES "public"."pilots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flights" ADD CONSTRAINT "flights_aircraft_id_aircrafts_id_fk" FOREIGN KEY ("aircraft_id") REFERENCES "public"."aircrafts"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flights" ADD CONSTRAINT "flights_departure_airport_id_airports_identifier_fk" FOREIGN KEY ("departure_airport_id") REFERENCES "public"."airports"("identifier") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "flights" ADD CONSTRAINT "flights_arrival_airport_id_airports_identifier_fk" FOREIGN KEY ("arrival_airport_id") REFERENCES "public"."airports"("identifier") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "flights_etd_index" ON "flights" USING btree ("etd");--> statement-breakpoint
CREATE INDEX "flights_departure_airport_index" ON "flights" USING btree ("departure_airport_id");--> statement-breakpoint
CREATE INDEX "flights_arrival_airport_index" ON "flights" USING btree ("arrival_airport_id");