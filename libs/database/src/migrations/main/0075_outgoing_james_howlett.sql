CREATE TYPE "public"."app_variable_data_type" AS ENUM('Float', 'Integer', 'Boolean', 'String', 'Date', 'Time', 'DateTime');--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "category" varchar(255) DEFAULT 'GENERAL' NOT NULL;--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "data_type" "app_variable_data_type" DEFAULT 'String' NOT NULL;--> statement-breakpoint
ALTER TABLE "app_variables" ADD COLUMN "active_status" boolean DEFAULT true NOT NULL;--> statement-breakpoint
ALTER TABLE "app_variables" DROP COLUMN "label";