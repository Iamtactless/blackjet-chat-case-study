CREATE TABLE "careers" (
	"id" uuid PRIMARY KEY NOT NULL,
	"mailbox_id" varchar,
	"job_title" varchar,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "job_applications" (
	"id" uuid PRIMARY KEY NOT NULL,
	"career_id" uuid NOT NULL,
	"first_name" varchar NOT NULL,
	"last_name" varchar,
	"email" varchar NOT NULL,
	"phone" varchar,
	"ipv4" varchar,
	"ipv6" varchar,
	"current_salary" varchar,
	"desired_salary" varchar,
	"cover_letter" text,
	"is_visa_sponsorship" boolean DEFAULT false,
	"device" varchar,
	"browser_window_dimensions" varchar,
	"computer_screen_dimensions" varchar,
	"terms_and_policy" boolean DEFAULT true,
	"wildduck_mailbox" jsonb,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "job_applications" ADD CONSTRAINT "job_applications_career_id_careers_id_fk" FOREIGN KEY ("career_id") REFERENCES "public"."careers"("id") ON DELETE no action ON UPDATE no action;