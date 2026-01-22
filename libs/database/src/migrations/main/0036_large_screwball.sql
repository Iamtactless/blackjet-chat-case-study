CREATE TABLE "active_boutique_items" (
	"id" uuid PRIMARY KEY NOT NULL,
	"item_id" "item_type" NOT NULL,
	"start_at" timestamp with time zone,
	"end_at" timestamp with time zone,
	"disabled_at" timestamp with time zone,
	"created_at" timestamp with time zone DEFAULT now(),
	"modified_at" timestamp with time zone DEFAULT now(),
	"deleted_at" timestamp with time zone DEFAULT NULL
);
--> statement-breakpoint
ALTER TABLE "active_boutique_items" ADD CONSTRAINT "active_boutique_items_item_id_items_id_fk" FOREIGN KEY ("item_id") REFERENCES "public"."items"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "active_boutique_items_deleted_at_idx" ON "active_boutique_items" USING btree ("deleted_at") WHERE "active_boutique_items"."deleted_at" IS NULL;