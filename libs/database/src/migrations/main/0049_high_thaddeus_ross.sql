ALTER TYPE "public"."transaction_type" ADD VALUE 'MEMBERSHIP_FAILED_FINANCIAL';--> statement-breakpoint
ALTER TABLE "messages" ADD COLUMN "public_user_identifier" varchar;