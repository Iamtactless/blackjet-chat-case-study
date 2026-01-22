ALTER TYPE "public"."item_type" ADD VALUE 'RENEWAL_DAY_CHANGE_FEE' BEFORE 'GUEST_PASS';--> statement-breakpoint
CREATE TABLE "shortcodes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"query" text NOT NULL,
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "shortcodes_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE INDEX "shortcodes_name_idx" ON "shortcodes" USING btree ("name");