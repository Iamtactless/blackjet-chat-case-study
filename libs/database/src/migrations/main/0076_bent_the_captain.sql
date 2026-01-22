CREATE TABLE "public_user_logged_informations" (
	"id" uuid PRIMARY KEY NOT NULL,
	"public_user_identifier" varchar(255) NOT NULL,
	"cookie" uuid,
	"platform" varchar(100),
	"device_id" varchar(255),
	"device_name" varchar(255),
	"firebase_device_token" varchar(255),
	"ipv4" varchar(45),
	"ipv6" varchar(45),
	"visited_at" timestamp with time zone NOT NULL,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now()
);
--> statement-breakpoint
CREATE INDEX "idx_public_user_logged_informations_public_user_identifier" ON "public_user_logged_informations" USING btree ("public_user_identifier");--> statement-breakpoint
CREATE INDEX "idx_public_user_logged_informations_cookie" ON "public_user_logged_informations" USING btree ("cookie");--> statement-breakpoint
CREATE INDEX "idx_public_user_logged_informations_firebase_device_token" ON "public_user_logged_informations" USING btree ("firebase_device_token");--> statement-breakpoint
CREATE INDEX "idx_public_user_logged_informations_device_id" ON "public_user_logged_informations" USING btree ("device_id");--> statement-breakpoint
CREATE INDEX "idx_public_user_logged_informations_visited_at" ON "public_user_logged_informations" USING btree ("visited_at");--> statement-breakpoint
ALTER TABLE "session_participants" DROP COLUMN "public_user_device_token";