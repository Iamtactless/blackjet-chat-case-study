ALTER TABLE "address" ALTER COLUMN "street" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "state" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "state" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "city" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "city" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "post_code" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "post_code" SET DEFAULT '';--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "country" SET DATA TYPE varchar(255);--> statement-breakpoint
ALTER TABLE "address" ALTER COLUMN "country" SET DEFAULT 'Australia';--> statement-breakpoint
ALTER TABLE "address" DROP COLUMN "updated_at";