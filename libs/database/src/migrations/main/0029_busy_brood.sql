ALTER TABLE "current_phase" ALTER COLUMN "id" SET DATA TYPE text;--> statement-breakpoint
ALTER TABLE "current_phase" ALTER COLUMN "id" SET DEFAULT 'singleton';--> statement-breakpoint
ALTER TABLE "user_memberships" ALTER COLUMN "activation_date" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "current_phase" ADD COLUMN "status" "phase" NOT NULL;--> statement-breakpoint
ALTER TABLE "current_phase" DROP COLUMN "allow_all_to_activate_membership";--> statement-breakpoint
ALTER TABLE "current_phase" DROP COLUMN "is_preorder_early_access";--> statement-breakpoint
ALTER TABLE "current_phase" ADD CONSTRAINT "singleton_check" CHECK ("current_phase"."id" = 'singleton');