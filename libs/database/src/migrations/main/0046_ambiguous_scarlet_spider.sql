CREATE TYPE "public"."survey_type" AS ENUM('RADIO', 'CHECKBOX');--> statement-breakpoint
CREATE TYPE "public"."chip_variant" AS ENUM('INFO', 'WARNING', 'DANGER', 'SUCCESS');--> statement-breakpoint
CREATE TYPE "public"."order_shown" AS ENUM('TOP', 'SECOND_TOP', 'MOST_RECENT');--> statement-breakpoint
CREATE TABLE "homecard_categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" varchar NOT NULL,
	"label" varchar NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone,
	CONSTRAINT "homecard_categories_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "homecard_survey_options" (
	"id" uuid PRIMARY KEY NOT NULL,
	"homecard_survey_id" uuid NOT NULL,
	"value" varchar NOT NULL,
	"is_other" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "homecard_survey_records" (
	"id" uuid PRIMARY KEY NOT NULL,
	"homecard_survey_id" uuid NOT NULL,
	"user_id" uuid NOT NULL,
	"chosen_option_id" uuid NOT NULL,
	"other_values" varchar,
	"submitted_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "homecard_surveys" (
	"id" uuid PRIMARY KEY NOT NULL,
	"homecard_id" uuid NOT NULL,
	"question" varchar NOT NULL,
	"type" "survey_type" DEFAULT 'RADIO' NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "homecard_types" (
	"id" uuid PRIMARY KEY NOT NULL,
	"slug" varchar NOT NULL,
	"label" varchar NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone,
	CONSTRAINT "homecard_types_slug_unique" UNIQUE("slug")
);
--> statement-breakpoint
CREATE TABLE "homecards" (
	"id" uuid PRIMARY KEY NOT NULL,
	"label" varchar NOT NULL,
	"title" varchar NOT NULL,
	"description" text,
	"category_slug" varchar NOT NULL,
	"type_slug" varchar NOT NULL,
	"action_text" varchar,
	"chip_text" varchar,
	"chip_variant" "chip_variant",
	"icon_url" varchar,
	"close_allowed" boolean DEFAULT true,
	"snooze_allowed" boolean DEFAULT true,
	"disappear_duration" integer,
	"order_shown" "order_shown" DEFAULT 'MOST_RECENT',
	"created_by" uuid,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "user_homecard_activities" (
	"id" uuid PRIMARY KEY NOT NULL,
	"user_id" uuid NOT NULL,
	"homecard_id" uuid NOT NULL,
	"seen_at" timestamp with time zone,
	"snoozed_at" timestamp with time zone,
	"closed_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "homecard_survey_options" ADD CONSTRAINT "homecard_survey_options_homecard_survey_id_homecard_surveys_id_fk" FOREIGN KEY ("homecard_survey_id") REFERENCES "public"."homecard_surveys"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecard_survey_records" ADD CONSTRAINT "homecard_survey_records_homecard_survey_id_homecard_surveys_id_fk" FOREIGN KEY ("homecard_survey_id") REFERENCES "public"."homecard_surveys"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecard_survey_records" ADD CONSTRAINT "homecard_survey_records_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecard_survey_records" ADD CONSTRAINT "homecard_survey_records_chosen_option_id_homecard_survey_options_id_fk" FOREIGN KEY ("chosen_option_id") REFERENCES "public"."homecard_survey_options"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecard_surveys" ADD CONSTRAINT "homecard_surveys_homecard_id_homecards_id_fk" FOREIGN KEY ("homecard_id") REFERENCES "public"."homecards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecards" ADD CONSTRAINT "homecards_category_slug_homecard_categories_slug_fk" FOREIGN KEY ("category_slug") REFERENCES "public"."homecard_categories"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecards" ADD CONSTRAINT "homecards_type_slug_homecard_types_slug_fk" FOREIGN KEY ("type_slug") REFERENCES "public"."homecard_types"("slug") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "homecards" ADD CONSTRAINT "homecards_created_by_admins_id_fk" FOREIGN KEY ("created_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_homecard_activities" ADD CONSTRAINT "user_homecard_activities_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_homecard_activities" ADD CONSTRAINT "user_homecard_activities_homecard_id_homecards_id_fk" FOREIGN KEY ("homecard_id") REFERENCES "public"."homecards"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "homecard_categories_deleted_at_idx" ON "homecard_categories" USING btree ("deleted_at") WHERE "homecard_categories"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecard_categories_name_idx" ON "homecard_categories" USING btree ("label");--> statement-breakpoint
CREATE INDEX "homecard_categories_slug_idx" ON "homecard_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "homecard_survey_options_deleted_at_idx" ON "homecard_survey_options" USING btree ("deleted_at") WHERE "homecard_survey_options"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecard_survey_options_homecard_survey_id_idx" ON "homecard_survey_options" USING btree ("homecard_survey_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_options_is_other_idx" ON "homecard_survey_options" USING btree ("is_other");--> statement-breakpoint
CREATE INDEX "homecard_survey_records_deleted_at_idx" ON "homecard_survey_records" USING btree ("deleted_at") WHERE "homecard_survey_records"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecard_survey_records_homecard_survey_id_idx" ON "homecard_survey_records" USING btree ("homecard_survey_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_records_user_id_idx" ON "homecard_survey_records" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_records_chosen_option_id_idx" ON "homecard_survey_records" USING btree ("chosen_option_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_records_submitted_at_idx" ON "homecard_survey_records" USING btree ("submitted_at");--> statement-breakpoint
CREATE INDEX "homecard_surveys_deleted_at_idx" ON "homecard_surveys" USING btree ("deleted_at") WHERE "homecard_surveys"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecard_surveys_homecard_id_idx" ON "homecard_surveys" USING btree ("homecard_id");--> statement-breakpoint
CREATE INDEX "homecard_surveys_type_idx" ON "homecard_surveys" USING btree ("type");--> statement-breakpoint
CREATE INDEX "homecard_types_deleted_at_idx" ON "homecard_types" USING btree ("deleted_at") WHERE "homecard_types"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecard_types_name_idx" ON "homecard_types" USING btree ("label");--> statement-breakpoint
CREATE INDEX "homecard_types_slug_idx" ON "homecard_types" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "homecards_deleted_at_idx" ON "homecards" USING btree ("deleted_at") WHERE "homecards"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "homecards_category_slug_idx" ON "homecards" USING btree ("category_slug");--> statement-breakpoint
CREATE INDEX "homecards_type_slug_idx" ON "homecards" USING btree ("type_slug");--> statement-breakpoint
CREATE INDEX "homecards_order_shown_idx" ON "homecards" USING btree ("order_shown");--> statement-breakpoint
CREATE INDEX "user_homecard_activities_user_id_idx" ON "user_homecard_activities" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_homecard_activities_homecard_id_idx" ON "user_homecard_activities" USING btree ("homecard_id");--> statement-breakpoint
CREATE INDEX "user_homecard_activities_seen_at_idx" ON "user_homecard_activities" USING btree ("seen_at");--> statement-breakpoint
CREATE INDEX "user_homecard_activities_snoozed_at_idx" ON "user_homecard_activities" USING btree ("snoozed_at");--> statement-breakpoint
CREATE INDEX "user_homecard_activities_closed_at_idx" ON "user_homecard_activities" USING btree ("closed_at");