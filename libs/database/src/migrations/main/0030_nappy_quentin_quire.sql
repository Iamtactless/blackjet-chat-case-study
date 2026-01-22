ALTER TYPE "public"."item_type" ADD VALUE 'RENEWAL_DAY_CHANGE_FEE' BEFORE 'GUEST_PASS';--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP CONSTRAINT "penalty_transactions_pet_booking_unit_id_pet_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "penalty_transactions" DROP CONSTRAINT "penalty_transactions_person_booking_unit_id_person_booking_units_id_fk";
--> statement-breakpoint
ALTER TABLE "current_phase" ALTER COLUMN "id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "current_phase" ALTER COLUMN "id" SET DEFAULT 'singleton';--> statement-breakpoint
ALTER TABLE "penalty_transactions" ALTER COLUMN "pet_booking_unit_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ALTER COLUMN "person_booking_unit_id" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "user_memberships" ALTER COLUMN "activation_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "current_phase" ADD COLUMN "status" "phase" NOT NULL;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_pet_booking_unit_id_pet_booking_units_id_fk" FOREIGN KEY ("pet_booking_unit_id") REFERENCES "public"."pet_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "penalty_transactions" ADD CONSTRAINT "penalty_transactions_person_booking_unit_id_person_booking_units_id_fk" FOREIGN KEY ("person_booking_unit_id") REFERENCES "public"."person_booking_units"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "member_failed_financial_transactions_membership_id_idx" ON "member_failed_financial_transactions" USING btree ("membership_id");--> statement-breakpoint
ALTER TABLE "current_phase" DROP COLUMN "allow_all_to_activate_membership";--> statement-breakpoint
ALTER TABLE "current_phase" DROP COLUMN "is_preorder_early_access";--> statement-breakpoint
ALTER TABLE "current_phase" ADD CONSTRAINT "singleton_check" CHECK ("current_phase"."id" = 'singleton');