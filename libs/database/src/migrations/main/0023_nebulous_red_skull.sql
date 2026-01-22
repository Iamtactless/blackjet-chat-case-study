CREATE TABLE "shortcodes" (
	"id" uuid PRIMARY KEY NOT NULL,
	"name" varchar NOT NULL,
	"query" text NOT NULL,
	"param_names" text[],
	"description" text,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"modified_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "shortcodes_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE INDEX "shortcodes_name_idx" ON "shortcodes" USING btree ("name");