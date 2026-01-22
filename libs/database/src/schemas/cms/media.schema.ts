import { relations, sql } from 'drizzle-orm';
import { index, numeric, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooterAdditionalImages } from './homepage-footer-additional-images.schema';
import { payloadHomepageFooterAppStoreLinksOtherStores } from './homepage-footer-app-store-links-other-stores.schema';
import { payloadHomepageFooterSocialMediaLinks } from './homepage-footer-social-media-links.schema';
import { payloadHomepageFooter } from './homepage-footer.schema';
import { payloadHomepageHeader } from './homepage-header.schema';
import { payloadHomepageSection } from './homepage-section.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';
import { payloadTransactionIcon } from './transaction-icon.schema';

export const payloadMedia = payloadCmsSchema.table(
  'media',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    alt: varchar('alt').notNull(),
    prefix: varchar('prefix').default('cms'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    url: varchar('url'),
    thumbnailURL: varchar('thumbnail_u_r_l'),
    filename: varchar('filename'),
    mimeType: varchar('mime_type'),
    filesize: numeric('filesize'),
    width: numeric('width'),
    height: numeric('height'),
    focalX: numeric('focal_x'),
    focalY: numeric('focal_y'),
    sizesThumbnailUrl: varchar('sizes_thumbnail_url'),
    sizesThumbnailWidth: numeric('sizes_thumbnail_width'),
    sizesThumbnailHeight: numeric('sizes_thumbnail_height'),
    sizesThumbnailMimeType: varchar('sizes_thumbnail_mime_type'),
    sizesThumbnailFilesize: numeric('sizes_thumbnail_filesize'),
    sizesThumbnailFilename: varchar('sizes_thumbnail_filename'),
    sizesCardUrl: varchar('sizes_card_url'),
    sizesCardWidth: numeric('sizes_card_width'),
    sizesCardHeight: numeric('sizes_card_height'),
    sizesCardMimeType: varchar('sizes_card_mime_type'),
    sizesCardFilesize: numeric('sizes_card_filesize'),
    sizesCardFilename: varchar('sizes_card_filename'),
    sizesTabletUrl: varchar('sizes_tablet_url'),
    sizesTabletWidth: numeric('sizes_tablet_width'),
    sizesTabletHeight: numeric('sizes_tablet_height'),
    sizesTabletMimeType: varchar('sizes_tablet_mime_type'),
    sizesTabletFilesize: numeric('sizes_tablet_filesize'),
    sizesTabletFilename: varchar('sizes_tablet_filename'),
  },
  table => [
    index('media_created_at_idx').on(table.createdAt),
    uniqueIndex('media_filename_idx').on(table.filename),
    index('media_sizes_card_sizes_card_filename_idx').on(table.sizesCardFilename),
    index('media_sizes_tablet_sizes_tablet_filename_idx').on(table.sizesTabletFilename),
    index('media_sizes_thumbnail_sizes_thumbnail_filename_idx').on(table.sizesThumbnailFilename),
    index('media_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadMediaRelations = relations(payloadMedia, ({ one, many }) => ({
  payloadHomepageFooters: many(payloadHomepageFooter),
  payloadHomepageFooterAdditionalImages: many(payloadHomepageFooterAdditionalImages),
  payloadHomepageFooterAppStoreLinksOtherStores: many(
    payloadHomepageFooterAppStoreLinksOtherStores,
  ),
  payloadHomepageFooterSocialMediaLinks: many(payloadHomepageFooterSocialMediaLinks),
  payloadHomepageHeaders: many(payloadHomepageHeader),
  payloadHomepageSections: many(payloadHomepageSection),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  payloadTransactionIcons: many(payloadTransactionIcon),
}));

export const insertPayloadMediaSchema = createInsertSchema(payloadMedia);
export const selectPayloadMediaSchema = createSelectSchema(payloadMedia);

export type PayloadMedia = typeof payloadMedia.$inferSelect;
export type NewPayloadMedia = typeof payloadMedia.$inferInsert;
