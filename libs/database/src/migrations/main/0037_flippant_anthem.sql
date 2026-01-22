CREATE TABLE "enquiries" (
	"id" uuid PRIMARY KEY NOT NULL,
	"first_name" varchar NOT NULL,
	"last_name" varchar,
	"email" varchar NOT NULL,
	"phone" varchar,
	"subject" varchar NOT NULL,
	"enquiry" text NOT NULL,
	"ipv4" varchar,
	"ipv6" varchar,
	"device" varchar,
	"browser_window_dimensions" varchar,
	"computer_screen_dimensions" varchar,
	"account_type" varchar,
	"terms_and_policy" boolean DEFAULT true,
	"contact_us_category_id" uuid NOT NULL,
	"wildduck_mailbox" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "enquiries" ADD CONSTRAINT "enquiries_contact_us_category_id_contact_us_categories_id_fk" FOREIGN KEY ("contact_us_category_id") REFERENCES "public"."contact_us_categories"("id") ON DELETE no action ON UPDATE no action;