CREATE TYPE "public"."upload_status" AS ENUM('PENDING', 'UPLOADED', 'FAILED');--> statement-breakpoint
CREATE TYPE "public"."message_status" AS ENUM('SENT', 'EDITED', 'DELETED');--> statement-breakpoint
CREATE TYPE "public"."message_type" AS ENUM('TEXT', 'ATTACHMENT', 'SYSTEM');--> statement-breakpoint
CREATE TYPE "public"."participant_role" AS ENUM('CUSTOMER', 'ADMIN', 'SUPERVISOR');--> statement-breakpoint
CREATE TYPE "public"."participant_status" AS ENUM('ACTIVE', 'IDLE', 'DISCONNECTED');--> statement-breakpoint
CREATE TYPE "public"."session_status" AS ENUM('ACTIVE', 'RESOLVED', 'ARCHIVED');--> statement-breakpoint
CREATE TYPE "public"."session_type" AS ENUM('CUSTOMER');--> statement-breakpoint
CREATE TYPE "public"."supervisor_action" AS ENUM('ENTERED', 'LEFT');--> statement-breakpoint
CREATE TABLE "chat_file_validations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"file_extension" varchar NOT NULL,
	"mime_type" varchar NOT NULL,
	"max_size_mb" integer DEFAULT 25,
	"is_allowed" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "chat_file_validations_file_extension_unique" UNIQUE("file_extension")
);
--> statement-breakpoint
CREATE TABLE "chat_session_heartbeats" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"participant_id" uuid NOT NULL,
	"last_heartbeat_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "hellozai_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"financial_transaction_id" uuid,
	"hellozai_transaction_id" uuid NOT NULL,
	"hellozai_data" json,
	"hellozai_status_code" varchar,
	"hellozai_payment_status" varchar,
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "message_attachments" (
	"id" uuid PRIMARY KEY NOT NULL,
	"message_id" uuid NOT NULL,
	"file_name" varchar NOT NULL,
	"file_type" varchar NOT NULL,
	"file_size" integer NOT NULL,
	"file_url" varchar NOT NULL,
	"thumbnail_url" varchar,
	"upload_status" "upload_status" DEFAULT 'PENDING',
	"created_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE TABLE "message_read_receipts" (
	"id" uuid PRIMARY KEY NOT NULL,
	"message_id" uuid NOT NULL,
	"user_id" uuid,
	"admin_id" uuid,
	"read_at" timestamp with time zone NOT NULL,
	CONSTRAINT "uk_message_read_receipts_message_user" UNIQUE("message_id","user_id"),
	CONSTRAINT "uk_message_read_receipts_message_admin" UNIQUE("message_id","admin_id")
);
--> statement-breakpoint
CREATE TABLE "messages" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"sender_user_id" uuid,
	"sender_admin_id" uuid,
	"message_type" "message_type" NOT NULL,
	"content" text,
	"status" "message_status" DEFAULT 'SENT' NOT NULL,
	"original_content" text,
	"deleted_at" timestamp with time zone,
	"can_edit_until" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"edited_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "session_participants" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_id" uuid NOT NULL,
	"user_id" uuid,
	"admin_id" uuid,
	"role" "participant_role" NOT NULL,
	"status" "participant_status" DEFAULT 'ACTIVE' NOT NULL,
	"socket_id" varchar,
	"joined_at" timestamp with time zone NOT NULL,
	"left_at" timestamp with time zone,
	"last_seen_at" timestamp with time zone,
	"last_seen_message_id" uuid,
	"is_typing" boolean DEFAULT false,
	"entered_supervisor_mode" boolean DEFAULT false,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "uk_session_participants_session_user" UNIQUE("session_id","user_id"),
	CONSTRAINT "uk_session_participants_session_admin" UNIQUE("session_id","admin_id")
);
--> statement-breakpoint
CREATE TABLE "sessions" (
	"id" uuid PRIMARY KEY NOT NULL,
	"session_type" "session_type" NOT NULL,
	"created_by_user_id" uuid,
	"created_by_admin_id" uuid,
	"assigned_admin_id" uuid,
	"status" "session_status" DEFAULT 'ACTIVE' NOT NULL,
	"is_public_user" boolean DEFAULT false,
	"public_user_name" varchar,
	"public_user_identifier" varchar,
	"resolved_at" timestamp with time zone,
	"resolved_by" uuid,
	"last_activity_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "supervisor_chat_access_logs" (
	"id" uuid PRIMARY KEY NOT NULL,
	"supervisor_id" uuid NOT NULL,
	"session_id" uuid NOT NULL,
	"action" "supervisor_action" NOT NULL,
	"performed_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "support_availability" (
	"id" uuid PRIMARY KEY NOT NULL,
	"day_of_week" integer NOT NULL,
	"start_time" time NOT NULL,
	"end_time" time NOT NULL,
	"timezone" varchar DEFAULT 'Australia/Sydney' NOT NULL,
	"is_active" boolean DEFAULT true,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::text;--> statement-breakpoint
DROP TYPE "public"."chat_status";--> statement-breakpoint
CREATE TYPE "public"."chat_status" AS ENUM('ONLINE', 'OFFLINE', 'IDLE');--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DEFAULT 'OFFLINE'::"public"."chat_status";--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "status" SET DATA TYPE "public"."chat_status" USING "status"::"public"."chat_status";--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "socket_id" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "admin_chat_status" ALTER COLUMN "firebase_device_token" SET DATA TYPE varchar;--> statement-breakpoint
ALTER TABLE "chat_session_heartbeats" ADD CONSTRAINT "chat_session_heartbeats_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "chat_session_heartbeats" ADD CONSTRAINT "chat_session_heartbeats_participant_id_session_participants_id_fk" FOREIGN KEY ("participant_id") REFERENCES "public"."session_participants"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "hellozai_logs" ADD CONSTRAINT "hellozai_logs_financial_transaction_id_financial_transactions_id_fk" FOREIGN KEY ("financial_transaction_id") REFERENCES "public"."financial_transactions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_attachments" ADD CONSTRAINT "message_attachments_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_read_receipts" ADD CONSTRAINT "message_read_receipts_message_id_messages_id_fk" FOREIGN KEY ("message_id") REFERENCES "public"."messages"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_read_receipts" ADD CONSTRAINT "message_read_receipts_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "message_read_receipts" ADD CONSTRAINT "message_read_receipts_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_user_id_users_id_fk" FOREIGN KEY ("sender_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "messages" ADD CONSTRAINT "messages_sender_admin_id_admins_id_fk" FOREIGN KEY ("sender_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "session_participants" ADD CONSTRAINT "session_participants_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_created_by_user_id_users_id_fk" FOREIGN KEY ("created_by_user_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_created_by_admin_id_admins_id_fk" FOREIGN KEY ("created_by_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_assigned_admin_id_admins_id_fk" FOREIGN KEY ("assigned_admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "sessions" ADD CONSTRAINT "sessions_resolved_by_admins_id_fk" FOREIGN KEY ("resolved_by") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supervisor_chat_access_logs" ADD CONSTRAINT "supervisor_chat_access_logs_supervisor_id_admins_id_fk" FOREIGN KEY ("supervisor_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "supervisor_chat_access_logs" ADD CONSTRAINT "supervisor_chat_access_logs_session_id_sessions_id_fk" FOREIGN KEY ("session_id") REFERENCES "public"."sessions"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "idx_chat_file_validations_file_extension" ON "chat_file_validations" USING btree ("file_extension");--> statement-breakpoint
CREATE INDEX "idx_chat_file_validations_is_allowed" ON "chat_file_validations" USING btree ("is_allowed");--> statement-breakpoint
CREATE INDEX "idx_chat_session_heartbeats_session_id" ON "chat_session_heartbeats" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_chat_session_heartbeats_participant_id" ON "chat_session_heartbeats" USING btree ("participant_id");--> statement-breakpoint
CREATE INDEX "idx_chat_session_heartbeats_last_heartbeat_at" ON "chat_session_heartbeats" USING btree ("last_heartbeat_at");--> statement-breakpoint
CREATE INDEX "idx_message_attachments_message_id" ON "message_attachments" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "idx_message_read_receipts_message_id" ON "message_read_receipts" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "idx_messages_session_id" ON "messages" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_messages_created_at" ON "messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "idx_messages_session_created_at" ON "messages" USING btree ("session_id","created_at");--> statement-breakpoint
CREATE INDEX "idx_session_participants_session_id" ON "session_participants" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_session_participants_user_id" ON "session_participants" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "idx_session_participants_admin_id" ON "session_participants" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "idx_session_participants_status" ON "session_participants" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_sessions_created_by_user_id" ON "sessions" USING btree ("created_by_user_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_assigned_admin_id" ON "sessions" USING btree ("assigned_admin_id");--> statement-breakpoint
CREATE INDEX "idx_sessions_status" ON "sessions" USING btree ("status");--> statement-breakpoint
CREATE INDEX "idx_sessions_is_public_user" ON "sessions" USING btree ("is_public_user");--> statement-breakpoint
CREATE INDEX "idx_sessions_deleted_at" ON "sessions" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "idx_sessions_last_activity_at" ON "sessions" USING btree ("last_activity_at");--> statement-breakpoint
CREATE INDEX "idx_supervisor_chat_access_logs_supervisor_id" ON "supervisor_chat_access_logs" USING btree ("supervisor_id");--> statement-breakpoint
CREATE INDEX "idx_supervisor_chat_access_logs_session_id" ON "supervisor_chat_access_logs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "idx_supervisor_chat_access_logs_performed_at" ON "supervisor_chat_access_logs" USING btree ("performed_at");--> statement-breakpoint
CREATE INDEX "idx_support_availability_day_of_week" ON "support_availability" USING btree ("day_of_week");--> statement-breakpoint
CREATE INDEX "idx_support_availability_is_active" ON "support_availability" USING btree ("is_active");--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "socket_id";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "internal_socket_id";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "chat_with";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "internal_chat_with";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "status";--> statement-breakpoint
ALTER TABLE "admins" DROP COLUMN "firebase_device_token";