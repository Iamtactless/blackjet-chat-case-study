ALTER TABLE "user_verifications" ALTER COLUMN "verification_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."verification_type";--> statement-breakpoint
CREATE TYPE "public"."verification_type" AS ENUM('PASSPORT', 'DRIVERS_LICENSE', 'ID_CARD');--> statement-breakpoint
ALTER TABLE "user_verifications" ALTER COLUMN "verification_type" SET DATA TYPE "public"."verification_type" USING "verification_type"::"public"."verification_type";--> statement-breakpoint
ALTER TABLE "veriff_session" ALTER COLUMN "document_type" SET DATA TYPE text;--> statement-breakpoint
DROP TYPE "public"."document_type";--> statement-breakpoint
CREATE TYPE "public"."document_type" AS ENUM('PASSPORT', 'DRIVERS_LICENSE', 'ID_CARD');--> statement-breakpoint
ALTER TABLE "veriff_session" ALTER COLUMN "document_type" SET DATA TYPE "public"."document_type" USING "document_type"::"public"."document_type";