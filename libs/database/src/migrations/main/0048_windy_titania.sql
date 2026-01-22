CREATE TYPE "public"."award_type" AS ENUM('MEMBERSHIP', 'REFERRAL');--> statement-breakpoint
ALTER TYPE "public"."transaction_type" ADD VALUE 'MEMBERSHIP_ACTIVATION';--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" RENAME COLUMN "refunded_from_financial_transactions_id" TO "original_financial_transaction_id";--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" DROP CONSTRAINT "financial_transactions_refund_details_refunded_from_financial_transactions_id_financial_transactions_id_fk";
--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" DROP CONSTRAINT "heart_beat_sessions_booking_id_bookings_id_fk";
--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" DROP CONSTRAINT "heart_beat_sessions_temp_held_seat_id_temp_held_seats_id_fk";
--> statement-breakpoint
ALTER TABLE "membership_cron_job_logs" DROP CONSTRAINT "membership_cron_job_logs_user_membership_id_user_memberships_id_fk";
--> statement-breakpoint
ALTER TABLE "temp_held_seats" DROP CONSTRAINT "temp_held_seats_person_booking_unit_id_person_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "temp_held_seats" DROP CONSTRAINT "temp_held_seats_pet_booking_unit_id_pet_booking_units_id_fk";
--> statement-breakpoint
DROP INDEX "financial_transactions_refund_details_refunded_from_financial_transactions_id_idx";--> statement-breakpoint
ALTER TABLE "awards_transactions" ADD COLUMN "type" "award_type" DEFAULT 'MEMBERSHIP' NOT NULL;--> statement-breakpoint
ALTER TABLE "item_consumption_transactions" ADD COLUMN "voided_at" timestamp with time zone DEFAULT NULL;--> statement-breakpoint
ALTER TABLE "transactions" ADD COLUMN "is_user_visible" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "financial_transactions_refund_details" ADD CONSTRAINT "financial_transactions_refund_details_original_financial_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("original_financial_transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" ADD CONSTRAINT "heart_beat_sessions_booking_id_bookings_id_fk" FOREIGN KEY ("booking_id") REFERENCES "public"."bookings"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "heart_beat_sessions" ADD CONSTRAINT "heart_beat_sessions_temp_held_seat_id_temp_held_seats_id_fk" FOREIGN KEY ("temp_held_seat_id") REFERENCES "public"."temp_held_seats"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD CONSTRAINT "temp_held_seats_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "temp_held_seats" ADD CONSTRAINT "temp_held_seats_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "financial_transactions_refund_details_original_financial_transaction_id_idx" ON "financial_transactions_refund_details" USING btree ("original_financial_transaction_id");--> statement-breakpoint
ALTER TABLE "complementary_transactions" DROP COLUMN "icon_url";--> statement-breakpoint
ALTER TABLE "transactions" DROP COLUMN "transaction_sub_type";