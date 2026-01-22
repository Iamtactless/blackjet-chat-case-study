CREATE TYPE "public"."payment_method_type" AS ENUM('GIFT_CARDS', 'CREDIT_CARDS');--> statement-breakpoint
CREATE TYPE "public"."item_type" AS ENUM('OTIF', 'GUEST_PASS', 'GUEST_PASS_2', 'GUEST_PASS_4', 'GUEST_PASS_6', 'GUEST_PASS_8', 'GUEST_PASS_10', 'GUEST_PASS_12', 'PET_PASS', 'RESET_VOUCHER', 'GIFT_CARD_1', 'GIFT_CARD_2', 'GIFT_CARD_3', 'GIFT_CARD_4', 'GIFT_CARD_5', 'GIFT_CARD_6', 'GIFT_CARD_7', 'GIFT_CARD_8', 'GIFT_CARD_9', 'GIFT_CARD_10', 'GIFT_CARD_11', 'GIFT_CARD_12');--> statement-breakpoint
CREATE TYPE "public"."region_enum" AS ENUM('AUSTRALIA', 'NON_AUSTRALIA');--> statement-breakpoint
CREATE TYPE "public"."returning_user_status" AS ENUM('FEE_PENDING', 'PAID', 'REFUNDED');--> statement-breakpoint
CREATE TYPE "public"."type" AS ENUM('helper', 'toast');--> statement-breakpoint
CREATE TYPE "public"."decision_results" AS ENUM('PENDING', 'APPROVED', 'DENIED');--> statement-breakpoint
CREATE TYPE "public"."transaction_type" AS ENUM('AWARDS', 'COMPLEMENTARY', 'FINANCIAL', 'PENALTY_APPLIED', 'ITEM_CONSUMPTION', 'PET_LIABILITY');--> statement-breakpoint
CREATE TYPE "public"."policy_type" AS ENUM('BANNED', 'ALPHAID', 'AUSPHONE', 'USAPHONE');--> statement-breakpoint
CREATE TYPE "public"."animal_type" AS ENUM('DOG', 'CAT');--> statement-breakpoint
CREATE TYPE "public"."gender" AS ENUM('MALE', 'FEMALE');--> statement-breakpoint
CREATE TYPE "public"."verify_status" AS ENUM('PENDING', 'VERIFIED', 'REJECTED');--> statement-breakpoint
CREATE TYPE "public"."verification_type" AS ENUM('PASSPORT', 'DRIVER_LICENSE', 'ID_CARD');--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('PASSPORT', 'DRIVER_LICENSE', 'ID_CARD');--> statement-breakpoint
CREATE TABLE "complementary_transactions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"transaction_id" uuid NOT NULL,
	"display_text" text,
	"icon_url" varchar,
	"quantity" integer NOT NULL,
	"item_id" "item_type",
	"membership_id" uuid,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "guest_invites" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"created_at" timestamp DEFAULT now(),
	"modified_at" timestamp DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "hellozai_customers" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"hellozai_customer_id" varchar(50) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "industries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"industry" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "items" (
	"id" "item_type" PRIMARY KEY NOT NULL,
	"name" text,
	"units_per_item" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "mongodb_user_mapping" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"mongodb_user_id" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "allowed_payment_countries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"country" varchar(100) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "payment_gateway_percentages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"payment_gateway_id" uuid,
	"card_type" varchar(255) NOT NULL,
	"region" "region_enum" NOT NULL,
	"decimal_ratio" numeric(4, 4) NOT NULL,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "payment_gateways" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "new_returning_users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"returning_user_status" "returning_user_status" DEFAULT 'FEE_PENDING',
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "toast_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"type" "type" DEFAULT 'helper',
	"message" varchar(255) NOT NULL,
	"api_name" varchar(255) NOT NULL,
	"field_name" varchar(255) NOT NULL,
	"error_type" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "transaction_approvals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"transaction_id" uuid NOT NULL,
	"requested_by" uuid,
	"requester_notes" text,
	"approved_by" uuid,
	"approver_notes" text,
	"decision_results" "decision_results" DEFAULT 'PENDING' NOT NULL,
	"decision_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "transactions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"transaction_type" "transaction_type" NOT NULL,
	"transaction_sub_type" varchar,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "country_sending_policies" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"country_code" varchar(255) NOT NULL,
	"policy" "policy_type" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_cards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"ccrd_id" uuid,
	"card_type" varchar(255) NOT NULL,
	"expiry_month" integer NOT NULL,
	"expiry_year" integer NOT NULL,
	"last_4_digits" varchar(4) NOT NULL,
	"is_primary_card" boolean DEFAULT false,
	"business_name" varchar(255),
	"abn" varchar(11),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"user_deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_incomes" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"annual_income" integer,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_industries" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"industry" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_inventories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"guest_passes" integer DEFAULT 0,
	"unavailable_guest_passes" integer DEFAULT 0,
	"underway_guest_passes" integer DEFAULT 0,
	"guest_passes_in_penalty" integer DEFAULT 0,
	"pet_passes" integer DEFAULT 0,
	"pet_passes_in_penalty" integer DEFAULT 0,
	"unavailable_reusables" integer DEFAULT 0,
	"available_reusables" integer DEFAULT 0,
	"reusables_in_penalty" integer DEFAULT 0,
	"reset_vouchers" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_onboarding_progress" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"is_email_field_completed" boolean DEFAULT false,
	"is_phone_field_completed" boolean DEFAULT false,
	"is_information_page_completed" boolean DEFAULT false,
	"is_membership_payment_page_completed" boolean DEFAULT false,
	"onboard_status" boolean DEFAULT false,
	"privacy_policy_terms_of_use" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_otp" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"otp" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_pet_assistance_animal" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"pet_id" uuid NOT NULL,
	"proof_of_assistance_animal_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_pets" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"picture_url" varchar(255),
	"animal_type" "animal_type",
	"name" varchar(255),
	"breed" varchar(255),
	"weight" integer DEFAULT 0,
	"pet_size" varchar(255),
	"gender" "gender",
	"age" integer DEFAULT 0,
	"bio" text,
	"pet_liability_signed_pdf_url" varchar(255),
	"assistance_animal" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_professions_data" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"occupation" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_profile_picture" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid,
	"profile_pic_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_special_needs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"blind" boolean DEFAULT false,
	"deaf" boolean DEFAULT false,
	"development_intellectual_disability" boolean DEFAULT false,
	"lap_held_infant_under_age_threshold" boolean DEFAULT false,
	"pregnant_less_than_threshold_weeks" boolean DEFAULT false,
	"pregnant_more_than_threshold_weeks" boolean DEFAULT false,
	"capable_of_brief_walks" boolean DEFAULT false,
	"reduced_mobility_details" text,
	"medical_conditions_details" text,
	"others_details" text,
	"name_of_infant" varchar(255),
	"birthday_of_infant" date,
	"proof_of_age_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_verifications" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"verification_type" "verification_type",
	"verify_status" "verify_status" DEFAULT 'PENDING',
	"submitted_at" timestamp with time zone,
	"verified_at" timestamp with time zone,
	"personal_info_change_count" integer DEFAULT 0,
	"created_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "veriff_decision" (
	"session_id" uuid NOT NULL,
	"pep_sanction_data" jsonb,
	"decision_data" jsonb,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "veriff_session" (
	"session_id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"document_type" "document_type",
	"event_data" jsonb,
	"front_url" varchar(255),
	"back_url" varchar(255),
	"selfie_url" varchar(255),
	"front_recording_url" varchar(255),
	"back_recording_url" varchar(255),
	"selfie_recording_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
DROP INDEX "user_logged_information_user_id_idx";--> statement-breakpoint
DROP INDEX "user_memberships_user_id_idx";--> statement-breakpoint
DROP INDEX "user_memberships_ended_at_idx";--> statement-breakpoint
ALTER TABLE "memberships" ALTER COLUMN "id" DROP DEFAULT;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD COLUMN "price" numeric(10, 2) NOT NULL;--> statement-breakpoint
ALTER TABLE "complementary_transactions" ADD CONSTRAINT "complementary_transactions_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complementary_transactions" ADD CONSTRAINT "complementary_transactions_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "complementary_transactions" ADD CONSTRAINT "complementary_transactions_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hellozai_customers" ADD CONSTRAINT "hellozai_customers_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "payment_gateway_percentages" ADD CONSTRAINT "payment_gateway_percentages_payment_gateway_id_payment_gateways_id_fk" FOREIGN KEY ("payment_gateway_id") REFERENCES "public"."payment_gateways"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "new_returning_users" ADD CONSTRAINT "new_returning_users_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_transaction_id_transactions_id_fk" FOREIGN KEY ("transaction_id") REFERENCES "public"."transactions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_requested_by_admins_id_fk" FOREIGN KEY ("requested_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transaction_approvals" ADD CONSTRAINT "transaction_approvals_approved_by_admins_id_fk" FOREIGN KEY ("approved_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "transactions" ADD CONSTRAINT "transactions_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_cards" ADD CONSTRAINT "user_cards_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_incomes" ADD CONSTRAINT "user_incomes_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_industries" ADD CONSTRAINT "user_industries_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_inventories" ADD CONSTRAINT "user_inventories_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_onboarding_progress" ADD CONSTRAINT "user_onboarding_progress_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_otp" ADD CONSTRAINT "user_otp_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pet_assistance_animal" ADD CONSTRAINT "user_pet_assistance_animal_pet_id_user_pets_id_fk" FOREIGN KEY ("pet_id") REFERENCES "public"."user_pets"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_pets" ADD CONSTRAINT "user_pets_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_professions_data" ADD CONSTRAINT "user_professions_data_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_profile_picture" ADD CONSTRAINT "user_profile_picture_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_special_needs" ADD CONSTRAINT "user_special_needs_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_verifications" ADD CONSTRAINT "user_verifications_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_decision" ADD CONSTRAINT "veriff_decision_session_id_veriff_session_session_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."veriff_session"("session_id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "veriff_session" ADD CONSTRAINT "veriff_session_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "complementary_transactions_transaction_id_idx" ON "complementary_transactions" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "industry_idx" ON "industries" USING btree ("industry");--> statement-breakpoint
CREATE INDEX "country_idx" ON "allowed_payment_countries" USING btree ("country");--> statement-breakpoint
CREATE INDEX "payment_gateway_percentages_payment_gateway_id_idx" ON "payment_gateway_percentages" USING btree ("payment_gateway_id");--> statement-breakpoint
CREATE INDEX "payment_gateway_percentages_deleted_at_idx" ON "payment_gateway_percentages" USING btree ("deleted_at") WHERE "payment_gateway_percentages"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_id_idx" ON "new_returning_users" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "transaction_approvals_transaction_id_idx" ON "transaction_approvals" USING btree ("transaction_id");--> statement-breakpoint
CREATE INDEX "transaction_approvals_requested_by_idx" ON "transaction_approvals" USING btree ("requested_by");--> statement-breakpoint
CREATE INDEX "transaction_approvals_approved_by_idx" ON "transaction_approvals" USING btree ("approved_by");--> statement-breakpoint
CREATE INDEX "country_code_idx" ON "country_sending_policies" USING btree ("country_code");--> statement-breakpoint
CREATE INDEX "idx_user_cards_user_id" ON "user_cards" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_user_cards_user_deleted_at" ON "user_cards" USING btree ("user_deleted_at") WHERE "user_cards"."user_deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_incomes_user_id_idx" ON "user_incomes" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_incomes_non_deleted_idx" ON "user_incomes" USING btree ("deleted_at") WHERE "user_incomes"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_industries_user_id_idx" ON "user_industries" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_industries_active_records_idx" ON "user_industries" USING btree ("deleted_at") WHERE "user_industries"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_inventories_user_id_idx" ON "user_inventories" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_onboarding_progress_user_id_idx" ON "user_onboarding_progress" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_otp_user_id_idx" ON "user_otp" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_pet_assistance_pet_id_idx" ON "user_pet_assistance_animal" USING btree ("pet_id");--> statement-breakpoint
CREATE INDEX "user_pet_assistance_deleted_at_idx" ON "user_pet_assistance_animal" USING btree ("deleted_at") WHERE "user_pet_assistance_animal"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_pets_owner_id_idx" ON "user_pets" USING btree ("owner_id");--> statement-breakpoint
CREATE INDEX "user_pets_deleted_at_idx" ON "user_pets" USING btree ("deleted_at") WHERE "user_pets"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_professions_user_id_idx" ON "user_professions_data" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_professions_active_records_idx" ON "user_professions_data" USING btree ("deleted_at") WHERE "user_professions_data"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_profile_picture_user_id_idx" ON "user_profile_picture" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_profile_picture_active_records_idx" ON "user_profile_picture" USING btree ("deleted_at") WHERE "user_profile_picture"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_special_needs_user_id_idx" ON "user_special_needs" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_special_needs_deleted_at_idx" ON "user_special_needs" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "idx_user_verifications_user_id" ON "user_verifications" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_verifications_non_deleted_idx" ON "user_verifications" USING btree ("deleted_at") WHERE "user_verifications"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "veriff_session_user_id_idx" ON "veriff_session" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_logged_info_user_id_idx" ON "user_logged_information" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_membership_user_id_idx" ON "user_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_membership_ended_at_idx" ON "user_memberships" USING btree ("ended_at") WHERE "user_memberships"."ended_at" IS NULL;