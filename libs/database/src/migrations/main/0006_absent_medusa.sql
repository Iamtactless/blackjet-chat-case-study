CREATE TABLE "pilot_profile_picture" (
	"id" uuid PRIMARY KEY NOT NULL,
	"pilot_id" uuid NOT NULL,
	"profile_pic_url" varchar(255),
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"deleted_at" timestamp with time zone
);
--> statement-breakpoint
ALTER TABLE "pilot_profile_picture" ADD CONSTRAINT "pilot_profile_picture_pilot_id_pilots_id_fk" FOREIGN KEY ("pilot_id") REFERENCES "public"."pilots"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "pilot_profile_picture_pilot_id_index" ON "pilot_profile_picture" USING btree ("pilot_id");--> statement-breakpoint
CREATE INDEX "pilot_profile_picture_deleted_at_index" ON "pilot_profile_picture" USING btree ("deleted_at") WHERE deleted_at IS NULL;