CREATE TABLE "app_variables" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar(255) NOT NULL,
	"name" varchar(255) NOT NULL,
	"value" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "app_variables_name_unique" UNIQUE("name")
);
--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP CONSTRAINT "penalty_transactions_pet_booking_unit_id_pet_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP CONSTRAINT "penalty_transactions_person_booking_unit_id_person_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "penalty_transactions" ALTER COLUMN "pet_booking_unit_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ALTER COLUMN "person_booking_unit_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;