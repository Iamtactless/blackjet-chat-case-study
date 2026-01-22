CREATE TABLE "users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"full_legal_name" varchar(255),
	"preferred_name" varchar(255),
	"first_name" varchar(255),
	"middle_name" varchar(255),
	"last_name" varchar(255),
	"gender" varchar(255),
	"email" varchar(255),
	"phone" varchar(255),
	"birthday" date,
	"is_email_verified" boolean DEFAULT false,
	"is_phone_verified" boolean DEFAULT false,
	"onboarding_token" varchar(255),
	"account_closed_at" timestamp with time zone,
	"admin_disabled_at" timestamp with time zone,
	"deleted_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "users_email_unique" UNIQUE("email"),
	CONSTRAINT "users_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "user_logged_information" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"token" text,
	"refresh_token" varchar(255),
	"firebase_device_token" text,
	"platform" varchar(255),
	"device_id" varchar(255),
	"device_name" varchar(255),
	"ipv4" varchar(45),
	"ipv6" varchar(45),
	"login_date_time" timestamp with time zone,
	"logout_date_time" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "user_memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"user_id" uuid NOT NULL,
	"membership_id" uuid NOT NULL,
	"next_renewal_date" timestamp with time zone NOT NULL,
	"next_award_date" timestamp with time zone NOT NULL,
	"activation_date" timestamp with time zone NOT NULL,
	"purchased_at" timestamp with time zone NOT NULL,
	"ended_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "memberships" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"admin_disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "user_logged_information" ADD CONSTRAINT "user_logged_information_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD CONSTRAINT "user_memberships_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "user_memberships" ADD CONSTRAINT "user_memberships_membership_id_memberships_id_fk" FOREIGN KEY ("membership_id") REFERENCES "public"."memberships"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "email_idx" ON "users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "phone_idx" ON "users" USING btree ("phone");--> statement-breakpoint
CREATE INDEX "admin_disabled_idx" ON "users" USING btree ("admin_disabled_at") WHERE "users"."admin_disabled_at" IS NULL;--> statement-breakpoint
CREATE INDEX "deleted_idx" ON "users" USING btree ("deleted_at") WHERE "users"."deleted_at" IS NULL;--> statement-breakpoint
CREATE INDEX "user_logged_information_user_id_idx" ON "user_logged_information" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_memberships_user_id_idx" ON "user_memberships" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "user_memberships_ended_at_idx" ON "user_memberships" USING btree ("ended_at") WHERE "user_memberships"."ended_at" IS NULL;