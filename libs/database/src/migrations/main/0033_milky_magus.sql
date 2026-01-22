CREATE TABLE "contact_us_categories" (
	"id" uuid PRIMARY KEY NOT NULL,
	"category_name" text NOT NULL,
	"email" text NOT NULL,
	"display_name" text,
	"user_id" text,
	"password" text,
	"order" integer NOT NULL,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE INDEX "contact_us_categories_deleted_at_idx" ON "contact_us_categories" USING btree ("deleted_at") WHERE "contact_us_categories"."deleted_at" IS NULL;