CREATE TYPE "public"."otp_purpose" AS ENUM('password_reset', 'two_factor_authentication', 'login');--> statement-breakpoint
CREATE TYPE "public"."chat_status" AS ENUM('online', 'offline', 'idle', 'busy');--> statement-breakpoint
CREATE TYPE "public"."role_permission" AS ENUM('read', 'write', 'null');--> statement-breakpoint
CREATE TABLE "admin_login_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"attempt_time" timestamp with time zone DEFAULT now() NOT NULL,
	"ip_address" varchar(64) NOT NULL,
	"user_agent" varchar(255) NOT NULL,
	"was_successful" boolean NOT NULL,
	"failure_reason" varchar(255),
	"client_metadata" json
);
--> statement-breakpoint
CREATE TABLE "admin_otps" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"otp_hash" varchar(255) NOT NULL,
	"purpose" "otp_purpose" NOT NULL,
	"client_metadata" json,
	"expires_at" timestamp with time zone NOT NULL,
	"used_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admin_roles" (
	"admin_id" uuid NOT NULL,
	"role_id" varchar NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "admin_roles_admin_id_role_id_pk" PRIMARY KEY("admin_id","role_id")
);
--> statement-breakpoint
CREATE TABLE "admin_sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"refresh_token" varchar(255) NOT NULL,
	"ip_address" varchar(64) NOT NULL,
	"user_agent" varchar(255) NOT NULL,
	"is_active" boolean DEFAULT true NOT NULL,
	"device_info" json,
	"expires_at" timestamp with time zone NOT NULL,
	"last_used_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "admins" (
	"id" uuid PRIMARY KEY NOT NULL,
	"first_name" varchar(64) NOT NULL,
	"last_name" varchar(64),
	"email" varchar(128) NOT NULL,
	"phone" varchar(32),
	"country_code" varchar(8),
	"password" varchar(255) NOT NULL,
	"socket_id" varchar(255),
	"internal_socket_id" varchar(255),
	"chat_with" varchar(255),
	"internal_chat_with" varchar(255),
	"status" "chat_status" DEFAULT 'busy',
	"failed_attempts" integer DEFAULT 0,
	"lockout_until" timestamp with time zone,
	"request_count" integer DEFAULT 0,
	"firebase_device_token" varchar(255),
	"inactive_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone,
	CONSTRAINT "admins_email_unique" UNIQUE("email"),
	CONSTRAINT "admins_phone_unique" UNIQUE("phone")
);
--> statement-breakpoint
CREATE TABLE "features" (
	"id" varchar(255) PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "role_feature_access" (
	"role_id" varchar NOT NULL,
	"feature_id" varchar NOT NULL,
	"permission" "role_permission" DEFAULT 'null' NOT NULL,
	"assigned_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "role_feature_access_role_id_feature_id_pk" PRIMARY KEY("role_id","feature_id")
);
--> statement-breakpoint
CREATE TABLE "roles" (
	"id" varchar PRIMARY KEY NOT NULL,
	"name" varchar(255) NOT NULL,
	"description" varchar(255)
);
--> statement-breakpoint
ALTER TABLE "admin_login_logs" ADD CONSTRAINT "admin_login_logs_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_login_logs" ADD CONSTRAINT "admin_login_logs_session_id_admin_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."admin_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_otps" ADD CONSTRAINT "admin_otps_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_roles" ADD CONSTRAINT "admin_roles_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_roles" ADD CONSTRAINT "admin_roles_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "admin_sessions" ADD CONSTRAINT "admin_sessions_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_feature_access" ADD CONSTRAINT "role_feature_access_role_id_roles_id_fk" FOREIGN KEY ("role_id") REFERENCES "public"."roles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "role_feature_access" ADD CONSTRAINT "role_feature_access_feature_id_features_id_fk" FOREIGN KEY ("feature_id") REFERENCES "public"."features"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_login_logs_admin_id_index" ON "admin_login_logs" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "admin_login_logs_session_id_index" ON "admin_login_logs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "admin_login_logs_ip_address_index" ON "admin_login_logs" USING btree ("ip_address");--> statement-breakpoint
CREATE INDEX "admin_login_logs_attempt_time_index" ON "admin_login_logs" USING btree ("attempt_time");--> statement-breakpoint
CREATE INDEX "admin_login_logs_was_successful_index" ON "admin_login_logs" USING btree ("was_successful");--> statement-breakpoint
CREATE INDEX "admin_otps_admin_id_index" ON "admin_otps" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "admin_otps_purpose_index" ON "admin_otps" USING btree ("purpose");--> statement-breakpoint
CREATE INDEX "admin_otps_expires_at_index" ON "admin_otps" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "admin_sessions_admin_id_index" ON "admin_sessions" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "admin_sessions_ip_address_index" ON "admin_sessions" USING btree ("ip_address");--> statement-breakpoint
CREATE INDEX "admin_sessions_expires_at_index" ON "admin_sessions" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "admins_email_index" ON "admins" USING btree ("email");--> statement-breakpoint
CREATE INDEX "admins_inactive_at_index" ON "admins" USING btree ("inactive_at");