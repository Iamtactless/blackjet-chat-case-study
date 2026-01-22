CREATE TABLE "billing_address" (
	"id" uuid PRIMARY KEY NOT NULL,
	"street" varchar(255),
	"state" varchar(128),
	"city" varchar(128),
	"post_code" varchar(16),
	"country" varchar(128) DEFAULT 'Australia',
	"created_at" timestamp with time zone DEFAULT now(),
	"updated_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "ccds" (
	"id" uuid PRIMARY KEY NOT NULL,
	"card_holder_name" varchar(255) NOT NULL,
	"card_type" varchar(32) NOT NULL,
	"expiry_month" integer NOT NULL,
	"expiry_year" integer NOT NULL,
	"ver_id" varchar(255) NOT NULL,
	"billing_address_id" uuid,
	"hellozai_pay_src_id" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "ccds" ADD CONSTRAINT "ccds_billing_address_id_billing_address_id_fk" FOREIGN KEY ("billing_address_id") REFERENCES "public"."billing_address"("id") ON DELETE no action ON UPDATE no action;