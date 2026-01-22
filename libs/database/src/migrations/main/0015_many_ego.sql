ALTER TABLE "admin_otps" ALTER COLUMN "purpose" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."otp_purpose";--> statement-breakpoint
CREATE TYPE "public"."otp_purpose" AS ENUM('PASSWORD_RESET', 'TWO_FACTOR_AUTHENTICATION', 'LOGIN');--> statement-breakpoint
ALTER TABLE "admin_otps" ALTER COLUMN "purpose" SET DATA TYPE "public"."otp_purpose" USING "purpose"::"public"."otp_purpose";