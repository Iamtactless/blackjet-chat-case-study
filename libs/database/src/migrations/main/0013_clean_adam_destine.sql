CREATE TABLE "admin_chat_status" (
	"id" uuid PRIMARY KEY NOT NULL,
	"admin_id" uuid NOT NULL,
	"status" "chat_status" DEFAULT 'offline' NOT NULL,
	"socket_id" varchar(255),
	"last_activity_at" timestamp with time zone,
	"firebase_device_token" varchar(255),
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	CONSTRAINT "admin_chat_status_admin_id_unique" UNIQUE("admin_id")
);
--> statement-breakpoint
ALTER TABLE "admin_chat_status" ADD CONSTRAINT "admin_chat_status_admin_id_admins_id_fk" FOREIGN KEY ("admin_id") REFERENCES "public"."admins"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "admin_chat_status_admin_id_idx" ON "admin_chat_status" USING btree ("admin_id");--> statement-breakpoint
CREATE INDEX "admin_chat_status_status_idx" ON "admin_chat_status" USING btree ("status");