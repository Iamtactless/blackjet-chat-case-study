CREATE SCHEMA "payload_cms";
--> statement-breakpoint
CREATE TYPE "public"."homecard_survey_survey_type" AS ENUM('single', 'multiple');--> statement-breakpoint
CREATE TYPE "public"."homecards_announcements_dismiss_option" AS ENUM('close', 'snooze', 'none');--> statement-breakpoint
CREATE TYPE "public"."homecards_announcements_order_shown" AS ENUM('TOP', 'SECOND_TOP', 'MOST_RECENT');--> statement-breakpoint
CREATE TYPE "public"."homecards_messages_dismiss_option" AS ENUM('close', 'snooze', 'none');--> statement-breakpoint
CREATE TYPE "public"."homecards_messages_order_shown" AS ENUM('TOP', 'SECOND_TOP', 'MOST_RECENT');--> statement-breakpoint
CREATE TYPE "public"."homecards_special_sale_dismiss_option" AS ENUM('close', 'snooze', 'none');--> statement-breakpoint
CREATE TYPE "public"."homecards_special_sale_order_shown" AS ENUM('TOP', 'SECOND_TOP', 'MOST_RECENT');--> statement-breakpoint
CREATE TYPE "public"."homecards_dismiss_option" AS ENUM('close', 'snooze', 'none');--> statement-breakpoint
CREATE TYPE "public"."homecards_order_shown" AS ENUM('TOP', 'SECOND_TOP', 'MOST_RECENT');--> statement-breakpoint
CREATE TYPE "public"."homepage_header_button_style" AS ENUM('primary', 'secondary', 'outline');--> statement-breakpoint
CREATE TYPE "public"."homepage_section_alignment" AS ENUM('left', 'center', 'right');--> statement-breakpoint
CREATE TYPE "public"."homepage_section_cta_button_style" AS ENUM('primary', 'secondary', 'outline');--> statement-breakpoint
CREATE TYPE "public"."homepage_section_media_group_media_type" AS ENUM('image', 'video');--> statement-breakpoint
CREATE TYPE "public"."homepage_section_theme" AS ENUM('light', 'dark', 'custom');--> statement-breakpoint
CREATE TABLE "payload_cms"."faq_categories" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar NOT NULL,
	"slug" varchar NOT NULL,
	"description" varchar,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."faqs_rels" (
	"id" integer DEFAULT nextval('payload_cms.faqs_rels_id_seq'::regclass),
	"order" integer,
	"parent_id" uuid NOT NULL,
	"path" varchar NOT NULL,
	"faq_categories_id" uuid
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."faqs" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"question" varchar NOT NULL,
	"answer" varchar NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."feature_box" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar,
	"title" varchar NOT NULL,
	"body" varchar NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_category" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar NOT NULL,
	"slug" varchar NOT NULL,
	"description" varchar,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_survey_checkbox_options" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"label" varchar,
	"value" varchar,
	"is_default" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_survey_multiple_select_options" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"label" varchar,
	"value" varchar,
	"is_default" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_survey_radio_options" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"label" varchar,
	"value" varchar,
	"is_default" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_survey_single_select_options" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"label" varchar,
	"value" varchar,
	"is_default" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecard_survey" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"survey_type" "homecard_survey_survey_type" DEFAULT 'single' NOT NULL,
	"allow_other" boolean DEFAULT false,
	"other_label" varchar DEFAULT 'Other',
	"other_placeholder" varchar DEFAULT 'Please specify...',
	"is_required" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"survey_question" varchar NOT NULL,
	"appear_date" timestamp with time zone NOT NULL,
	"disappear_date" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecards_announcements" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar,
	"title" varchar NOT NULL,
	"description" varchar,
	"category_id" uuid,
	"dismiss_option" "homecards_announcements_dismiss_option" DEFAULT 'close' NOT NULL,
	"push_notification" boolean DEFAULT true,
	"disappear_duration" numeric,
	"order_shown" "homecards_announcements_order_shown" DEFAULT 'MOST_RECENT',
	"appear_date" timestamp with time zone NOT NULL,
	"disappear_date" timestamp with time zone,
	"collapsible" boolean DEFAULT false,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecards_buttons" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"text" varchar,
	"link" varchar
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecards_messages" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar,
	"title" varchar NOT NULL,
	"description" varchar,
	"category_id" uuid,
	"dismiss_option" "homecards_messages_dismiss_option" DEFAULT 'close' NOT NULL,
	"push_notification" boolean DEFAULT true,
	"disappear_duration" numeric,
	"order_shown" "homecards_messages_order_shown" DEFAULT 'MOST_RECENT',
	"appear_date" timestamp with time zone NOT NULL,
	"disappear_date" timestamp with time zone,
	"collapsible" boolean DEFAULT false,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecards_special_sale" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar,
	"title" varchar NOT NULL,
	"description" varchar,
	"category_id" uuid,
	"dismiss_option" "homecards_special_sale_dismiss_option" DEFAULT 'close' NOT NULL,
	"push_notification" boolean DEFAULT true,
	"disappear_duration" numeric,
	"order_shown" "homecards_special_sale_order_shown" DEFAULT 'MOST_RECENT',
	"chip_text" varchar,
	"chip_color" varchar,
	"appear_date" timestamp with time zone NOT NULL,
	"disappear_date" timestamp with time zone,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homecards" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar,
	"title" varchar NOT NULL,
	"description" varchar,
	"category_id" uuid,
	"push_notification" boolean DEFAULT true,
	"disappear_duration" numeric,
	"order_shown" "homecards_order_shown" DEFAULT 'MOST_RECENT',
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"dismiss_option" "homecards_dismiss_option" DEFAULT 'close' NOT NULL,
	"chip_text" varchar,
	"chip_color" varchar
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_footer_additional_images" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"name" varchar NOT NULL,
	"image_id" uuid NOT NULL,
	"link" varchar,
	"alt" varchar
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_footer_app_store_links_other_stores" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"store_name" varchar NOT NULL,
	"badge_id" uuid,
	"link" varchar NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_footer_footer_links" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"category" varchar,
	"text" varchar NOT NULL,
	"url" varchar NOT NULL,
	"open_in_new_tab" boolean DEFAULT false
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_footer_social_media_links" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"platform" varchar NOT NULL,
	"icon_id" uuid,
	"link" varchar NOT NULL,
	"open_in_new_tab" boolean DEFAULT true
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_footer" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar,
	"description" varchar,
	"app_store_links_apple_app_store_enabled" boolean DEFAULT false,
	"app_store_links_apple_app_store_badge_id" uuid,
	"app_store_links_apple_app_store_link" varchar,
	"app_store_links_google_play_store_enabled" boolean DEFAULT false,
	"app_store_links_google_play_store_badge_id" uuid,
	"app_store_links_google_play_store_link" varchar,
	"copyright_text" varchar DEFAULT '© 2025 All rights reserved.',
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_header" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"image_id" uuid,
	"button_enabled" boolean DEFAULT true,
	"button_text" varchar,
	"button_link" varchar,
	"button_style" "homepage_header_button_style" DEFAULT 'primary',
	"button_open_in_new_tab" boolean DEFAULT false,
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage_section" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"subtitle" varchar,
	"description" varchar,
	"media_group_media_type" "homepage_section_media_group_media_type" DEFAULT 'image' NOT NULL,
	"media_group_image_id" uuid,
	"media_group_video_id" uuid,
	"media_group_mobile_image_id" uuid,
	"media_group_overlay_enabled" boolean DEFAULT true,
	"media_group_overlay_color" varchar DEFAULT 'rgba(0, 0, 0, 0.5)',
	"cta_button_enabled" boolean DEFAULT true,
	"cta_button_text" varchar DEFAULT 'Pre order now',
	"cta_button_link" varchar,
	"cta_button_style" "homepage_section_cta_button_style" DEFAULT 'primary',
	"cta_button_open_in_new_tab" boolean DEFAULT false,
	"alignment" "homepage_section_alignment" DEFAULT 'center',
	"theme" "homepage_section_theme" DEFAULT 'dark',
	"custom_colors_background_color" varchar,
	"custom_colors_text_color" varchar,
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."homepage" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"some_text_field" varchar NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."in_app_text" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar NOT NULL,
	"title" varchar NOT NULL,
	"content" varchar NOT NULL,
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."legals" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"title" varchar NOT NULL,
	"content" varchar NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."media" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"alt" varchar NOT NULL,
	"prefix" varchar DEFAULT 'cms',
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"url" varchar,
	"thumbnail_u_r_l" varchar,
	"filename" varchar,
	"mime_type" varchar,
	"filesize" numeric,
	"width" numeric,
	"height" numeric,
	"focal_x" numeric,
	"focal_y" numeric,
	"sizes_thumbnail_url" varchar,
	"sizes_thumbnail_width" numeric,
	"sizes_thumbnail_height" numeric,
	"sizes_thumbnail_mime_type" varchar,
	"sizes_thumbnail_filesize" numeric,
	"sizes_thumbnail_filename" varchar,
	"sizes_card_url" varchar,
	"sizes_card_width" numeric,
	"sizes_card_height" numeric,
	"sizes_card_mime_type" varchar,
	"sizes_card_filesize" numeric,
	"sizes_card_filename" varchar,
	"sizes_tablet_url" varchar,
	"sizes_tablet_width" numeric,
	"sizes_tablet_height" numeric,
	"sizes_tablet_mime_type" varchar,
	"sizes_tablet_filesize" numeric,
	"sizes_tablet_filename" varchar
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."payload_locked_documents" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"global_slug" varchar,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."payload_locked_documents_rels" (
	"id" integer DEFAULT nextval('payload_cms.payload_locked_documents_rels_id_seq'::regclass),
	"order" integer,
	"parent_id" uuid NOT NULL,
	"path" varchar NOT NULL,
	"users_id" uuid,
	"media_id" uuid,
	"homepage_section_id" uuid,
	"homepage_header_id" uuid,
	"homepage_footer_id" uuid,
	"homecard_category_id" uuid,
	"homecards_id" uuid,
	"homecard_survey_id" uuid,
	"tooltips_id" uuid,
	"legals_id" uuid,
	"faqs_id" uuid,
	"in_app_text_id" uuid,
	"transaction_icon_id" uuid,
	"homecards_messages_id" uuid,
	"homecards_announcements_id" uuid,
	"homecards_special_sale_id" uuid
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."payload_migrations" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" varchar,
	"batch" numeric,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."payload_preferences" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar,
	"value" varchar,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."payload_preferences_rels" (
	"id" integer DEFAULT nextval('payload_cms.payload_preferences_rels_id_seq'::regclass),
	"order" integer,
	"parent_id" uuid NOT NULL,
	"path" varchar NOT NULL,
	"users_id" uuid
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."tooltips" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"key" varchar NOT NULL,
	"title" varchar NOT NULL,
	"content" varchar NOT NULL,
	"is_active" boolean DEFAULT true,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."transaction_icon" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"label" varchar NOT NULL,
	"asset_id" uuid NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."users" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"enable_a_p_i_key" boolean,
	"api_key" varchar,
	"api_key_index" varchar,
	"email" varchar NOT NULL,
	"reset_password_token" varchar,
	"reset_password_expiration" timestamp with time zone,
	"salt" varchar,
	"hash" varchar,
	"login_attempts" numeric DEFAULT '0',
	"lock_until" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "payload_cms"."users_sessions" (
	"_order" integer NOT NULL,
	"_parent_id" uuid NOT NULL,
	"id" varchar,
	"created_at" timestamp with time zone,
	"expires_at" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE UNIQUE INDEX "faq_categories_slug_idx" ON "payload_cms"."faq_categories" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "faq_categories_updated_at_idx" ON "payload_cms"."faq_categories" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "faq_categories_created_at_idx" ON "payload_cms"."faq_categories" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "faqs_rels_order_idx" ON "payload_cms"."faqs_rels" USING btree ("order");--> statement-breakpoint
CREATE INDEX "faqs_rels_parent_idx" ON "payload_cms"."faqs_rels" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "faqs_rels_path_idx" ON "payload_cms"."faqs_rels" USING btree ("path");--> statement-breakpoint
CREATE INDEX "faqs_rels_faq_categories_id_idx" ON "payload_cms"."faqs_rels" USING btree ("faq_categories_id");--> statement-breakpoint
CREATE INDEX "faqs_updated_at_idx" ON "payload_cms"."faqs" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "faqs_created_at_idx" ON "payload_cms"."faqs" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "feature_box_updated_at_idx" ON "payload_cms"."feature_box" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "feature_box_created_at_idx" ON "payload_cms"."feature_box" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "homecard_category_slug_idx" ON "payload_cms"."homecard_category" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "homecard_category_updated_at_idx" ON "payload_cms"."homecard_category" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecard_category_created_at_idx" ON "payload_cms"."homecard_category" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homecard_survey_checkbox_options_order_idx" ON "payload_cms"."homecard_survey_checkbox_options" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homecard_survey_checkbox_options_parent_id_idx" ON "payload_cms"."homecard_survey_checkbox_options" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_multiple_select_options_order_idx" ON "payload_cms"."homecard_survey_multiple_select_options" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homecard_survey_multiple_select_options_parent_id_idx" ON "payload_cms"."homecard_survey_multiple_select_options" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_radio_options_order_idx" ON "payload_cms"."homecard_survey_radio_options" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homecard_survey_radio_options_parent_id_idx" ON "payload_cms"."homecard_survey_radio_options" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_single_select_options_order_idx" ON "payload_cms"."homecard_survey_single_select_options" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homecard_survey_single_select_options_parent_id_idx" ON "payload_cms"."homecard_survey_single_select_options" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homecard_survey_updated_at_idx" ON "payload_cms"."homecard_survey" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecard_survey_created_at_idx" ON "payload_cms"."homecard_survey" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homecards_announcements_category_idx" ON "payload_cms"."homecards_announcements" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "homecards_announcements_updated_at_idx" ON "payload_cms"."homecards_announcements" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecards_announcements_created_at_idx" ON "payload_cms"."homecards_announcements" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homecards_buttons_order_idx" ON "payload_cms"."homecards_buttons" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homecards_buttons_parent_id_idx" ON "payload_cms"."homecards_buttons" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homecards_messages_category_idx" ON "payload_cms"."homecards_messages" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "homecards_messages_updated_at_idx" ON "payload_cms"."homecards_messages" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecards_messages_created_at_idx" ON "payload_cms"."homecards_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homecards_special_sale_category_idx" ON "payload_cms"."homecards_special_sale" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "homecards_special_sale_updated_at_idx" ON "payload_cms"."homecards_special_sale" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecards_special_sale_created_at_idx" ON "payload_cms"."homecards_special_sale" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homecards_category_idx" ON "payload_cms"."homecards" USING btree ("category_id");--> statement-breakpoint
CREATE INDEX "homecards_updated_at_idx" ON "payload_cms"."homecards" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homecards_created_at_idx" ON "payload_cms"."homecards" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homepage_footer_additional_images_order_idx" ON "payload_cms"."homepage_footer_additional_images" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homepage_footer_additional_images_parent_id_idx" ON "payload_cms"."homepage_footer_additional_images" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_additional_images_image_idx" ON "payload_cms"."homepage_footer_additional_images" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_app_store_links_other_stores_order_idx" ON "payload_cms"."homepage_footer_app_store_links_other_stores" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homepage_footer_app_store_links_other_stores_parent_id_idx" ON "payload_cms"."homepage_footer_app_store_links_other_stores" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_app_store_links_other_stores_badge_idx" ON "payload_cms"."homepage_footer_app_store_links_other_stores" USING btree ("badge_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_footer_links_order_idx" ON "payload_cms"."homepage_footer_footer_links" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homepage_footer_footer_links_parent_id_idx" ON "payload_cms"."homepage_footer_footer_links" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_social_media_links_order_idx" ON "payload_cms"."homepage_footer_social_media_links" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "homepage_footer_social_media_links_parent_id_idx" ON "payload_cms"."homepage_footer_social_media_links" USING btree ("_parent_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_social_media_links_icon_idx" ON "payload_cms"."homepage_footer_social_media_links" USING btree ("icon_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_app_store_links_apple_app_store_app_stor_idx" ON "payload_cms"."homepage_footer" USING btree ("app_store_links_apple_app_store_badge_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_app_store_links_google_play_store_app_st_idx" ON "payload_cms"."homepage_footer" USING btree ("app_store_links_google_play_store_badge_id");--> statement-breakpoint
CREATE INDEX "homepage_footer_updated_at_idx" ON "payload_cms"."homepage_footer" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homepage_footer_created_at_idx" ON "payload_cms"."homepage_footer" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homepage_header_image_idx" ON "payload_cms"."homepage_header" USING btree ("image_id");--> statement-breakpoint
CREATE INDEX "homepage_header_updated_at_idx" ON "payload_cms"."homepage_header" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homepage_header_created_at_idx" ON "payload_cms"."homepage_header" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homepage_section_media_group_media_group_image_idx" ON "payload_cms"."homepage_section" USING btree ("media_group_image_id");--> statement-breakpoint
CREATE INDEX "homepage_section_media_group_media_group_video_idx" ON "payload_cms"."homepage_section" USING btree ("media_group_video_id");--> statement-breakpoint
CREATE INDEX "homepage_section_media_group_media_group_mobile_image_idx" ON "payload_cms"."homepage_section" USING btree ("media_group_mobile_image_id");--> statement-breakpoint
CREATE INDEX "homepage_section_updated_at_idx" ON "payload_cms"."homepage_section" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homepage_section_created_at_idx" ON "payload_cms"."homepage_section" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "homepage_updated_at_idx" ON "payload_cms"."homepage" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "homepage_created_at_idx" ON "payload_cms"."homepage" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "in_app_text_label_idx" ON "payload_cms"."in_app_text" USING btree ("label");--> statement-breakpoint
CREATE INDEX "in_app_text_updated_at_idx" ON "payload_cms"."in_app_text" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "in_app_text_created_at_idx" ON "payload_cms"."in_app_text" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "legals_updated_at_idx" ON "payload_cms"."legals" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "legals_created_at_idx" ON "payload_cms"."legals" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "media_updated_at_idx" ON "payload_cms"."media" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "media_created_at_idx" ON "payload_cms"."media" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "media_filename_idx" ON "payload_cms"."media" USING btree ("filename");--> statement-breakpoint
CREATE INDEX "media_sizes_thumbnail_sizes_thumbnail_filename_idx" ON "payload_cms"."media" USING btree ("sizes_thumbnail_filename");--> statement-breakpoint
CREATE INDEX "media_sizes_card_sizes_card_filename_idx" ON "payload_cms"."media" USING btree ("sizes_card_filename");--> statement-breakpoint
CREATE INDEX "media_sizes_tablet_sizes_tablet_filename_idx" ON "payload_cms"."media" USING btree ("sizes_tablet_filename");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_global_slug_idx" ON "payload_cms"."payload_locked_documents" USING btree ("global_slug");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_updated_at_idx" ON "payload_cms"."payload_locked_documents" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_created_at_idx" ON "payload_cms"."payload_locked_documents" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_legals_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("legals_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_faqs_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("faqs_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_in_app_text_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("in_app_text_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_transaction_icon_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("transaction_icon_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecards_messages_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecards_messages_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecards_announcements_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecards_announcements_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecards_special_sale_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecards_special_sale_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_order_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("order");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_parent_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_path_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("path");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_users_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("users_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_media_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("media_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homepage_section_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homepage_section_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homepage_header_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homepage_header_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homepage_footer_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homepage_footer_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecard_category_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecard_category_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecards_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecards_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_homecard_survey_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("homecard_survey_id");--> statement-breakpoint
CREATE INDEX "payload_locked_documents_rels_tooltips_id_idx" ON "payload_cms"."payload_locked_documents_rels" USING btree ("tooltips_id");--> statement-breakpoint
CREATE INDEX "payload_migrations_updated_at_idx" ON "payload_cms"."payload_migrations" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "payload_migrations_created_at_idx" ON "payload_cms"."payload_migrations" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "payload_preferences_key_idx" ON "payload_cms"."payload_preferences" USING btree ("key");--> statement-breakpoint
CREATE INDEX "payload_preferences_updated_at_idx" ON "payload_cms"."payload_preferences" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "payload_preferences_created_at_idx" ON "payload_cms"."payload_preferences" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "payload_preferences_rels_order_idx" ON "payload_cms"."payload_preferences_rels" USING btree ("order");--> statement-breakpoint
CREATE INDEX "payload_preferences_rels_parent_idx" ON "payload_cms"."payload_preferences_rels" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "payload_preferences_rels_path_idx" ON "payload_cms"."payload_preferences_rels" USING btree ("path");--> statement-breakpoint
CREATE INDEX "payload_preferences_rels_users_id_idx" ON "payload_cms"."payload_preferences_rels" USING btree ("users_id");--> statement-breakpoint
CREATE UNIQUE INDEX "tooltips_key_idx" ON "payload_cms"."tooltips" USING btree ("key");--> statement-breakpoint
CREATE INDEX "tooltips_updated_at_idx" ON "payload_cms"."tooltips" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "tooltips_created_at_idx" ON "payload_cms"."tooltips" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "transaction_icon_asset_idx" ON "payload_cms"."transaction_icon" USING btree ("asset_id");--> statement-breakpoint
CREATE INDEX "transaction_icon_updated_at_idx" ON "payload_cms"."transaction_icon" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "transaction_icon_created_at_idx" ON "payload_cms"."transaction_icon" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "users_updated_at_idx" ON "payload_cms"."users" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "users_created_at_idx" ON "payload_cms"."users" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "users_email_idx" ON "payload_cms"."users" USING btree ("email");--> statement-breakpoint
CREATE INDEX "users_sessions_order_idx" ON "payload_cms"."users_sessions" USING btree ("_order");--> statement-breakpoint
CREATE INDEX "users_sessions_parent_id_idx" ON "payload_cms"."users_sessions" USING btree ("_parent_id");