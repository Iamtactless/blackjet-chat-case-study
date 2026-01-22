ALTER TABLE "user_homecard_assignments" ADD COLUMN "viewed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD COLUMN "closed_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" ADD COLUMN "safety_video_watched_at" timestamp with time zone;--> statement-breakpoint
ALTER TABLE "user_homecard_assignments" DROP COLUMN "dismissed_at";