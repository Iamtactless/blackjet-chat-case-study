ALTER TABLE "payload_cms"."faqs" ALTER COLUMN "title" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "payload_cms"."faqs" ADD COLUMN "order" numeric DEFAULT '27' NOT NULL;--> statement-breakpoint
ALTER TABLE "payload_cms"."legals" ADD COLUMN "order" numeric DEFAULT '7' NOT NULL;--> statement-breakpoint
ALTER TABLE "payload_cms"."payload_locked_documents_rels" ADD COLUMN "faq_categories_id" uuid;--> statement-breakpoint
ALTER TABLE "payload_cms"."payload_locked_documents_rels" ADD COLUMN "feature_box_id" uuid;--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_faq_categories_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("faq_categories_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_feature_box_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("feature_box_id");