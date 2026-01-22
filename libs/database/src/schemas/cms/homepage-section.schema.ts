import { relations, sql } from 'drizzle-orm';
import { boolean, index, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadMedia } from './media.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const homepageSectionMediaGroupMediaTypeEnum = pgEnum(
  'homepage_section_media_group_media_type',
  ['image', 'video'],
);

export const homepageSectionCtaButtonStyleEnum = pgEnum('homepage_section_cta_button_style', [
  'primary',
  'secondary',
  'outline',
]);

export const homepageSectionAlignmentEnum = pgEnum('homepage_section_alignment', [
  'left',
  'center',
  'right',
]);

export const homepageSectionThemeEnum = pgEnum('homepage_section_theme', [
  'light',
  'dark',
  'custom',
]);

export const payloadHomepageSection = payloadCmsSchema.table(
  'homepage_section',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title').notNull(),
    subtitle: varchar('subtitle'),
    description: varchar('description'),
    mediaGroupMediaType: homepageSectionMediaGroupMediaTypeEnum('media_group_media_type')
      .notNull()
      .default('image'),
    mediaGroupImageId: uuid('media_group_image_id'),
    mediaGroupVideoId: uuid('media_group_video_id'),
    mediaGroupMobileImageId: uuid('media_group_mobile_image_id'),
    mediaGroupOverlayEnabled: boolean('media_group_overlay_enabled').default(true),
    mediaGroupOverlayColor: varchar('media_group_overlay_color').default('rgba(0, 0, 0, 0.5)'),
    ctaButtonEnabled: boolean('cta_button_enabled').default(true),
    ctaButtonText: varchar('cta_button_text').default('Pre order now'),
    ctaButtonLink: varchar('cta_button_link'),
    ctaButtonStyle: homepageSectionCtaButtonStyleEnum('cta_button_style').default('primary'),
    ctaButtonOpenInNewTab: boolean('cta_button_open_in_new_tab').default(false),
    alignment: homepageSectionAlignmentEnum('alignment').default('center'),
    theme: homepageSectionThemeEnum('theme').default('dark'),
    customColorsBackgroundColor: varchar('custom_colors_background_color'),
    customColorsTextColor: varchar('custom_colors_text_color'),
    isActive: boolean('is_active').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homepage_section_created_at_idx').on(table.createdAt),
    index('homepage_section_media_group_media_group_image_idx').on(table.mediaGroupImageId),
    index('homepage_section_media_group_media_group_mobile_image_idx').on(
      table.mediaGroupMobileImageId,
    ),
    index('homepage_section_media_group_media_group_video_idx').on(table.mediaGroupVideoId),
    index('homepage_section_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomepageSectionRelations = relations(
  payloadHomepageSection,
  ({ one, many }) => ({
    mediaGroupImage: one(payloadMedia, {
      fields: [payloadHomepageSection.mediaGroupImageId],
      references: [payloadMedia.id],
    }),
    mediaGroupMobileImage: one(payloadMedia, {
      fields: [payloadHomepageSection.mediaGroupMobileImageId],
      references: [payloadMedia.id],
    }),
    mediaGroupVideo: one(payloadMedia, {
      fields: [payloadHomepageSection.mediaGroupVideoId],
      references: [payloadMedia.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadHomepageSectionSchema = createInsertSchema(payloadHomepageSection);
export const selectPayloadHomepageSectionSchema = createSelectSchema(payloadHomepageSection);

export type PayloadHomepageSection = typeof payloadHomepageSection.$inferSelect;
export type NewPayloadHomepageSection = typeof payloadHomepageSection.$inferInsert;
