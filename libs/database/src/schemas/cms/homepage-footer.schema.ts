import { relations, sql } from 'drizzle-orm';
import { boolean, index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooterAdditionalImages } from './homepage-footer-additional-images.schema';
import { payloadHomepageFooterAppStoreLinksOtherStores } from './homepage-footer-app-store-links-other-stores.schema';
import { payloadHomepageFooterFooterLinks } from './homepage-footer-footer-links.schema';
import { payloadHomepageFooterSocialMediaLinks } from './homepage-footer-social-media-links.schema';
import { payloadMedia } from './media.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadHomepageFooter = payloadCmsSchema.table(
  'homepage_footer',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title'),
    description: varchar('description'),
    appStoreLinksAppleAppStoreEnabled: boolean('app_store_links_apple_app_store_enabled').default(
      false,
    ),
    appStoreLinksAppleAppStoreBadgeId: uuid('app_store_links_apple_app_store_badge_id'),
    appStoreLinksAppleAppStoreLink: varchar('app_store_links_apple_app_store_link'),
    appStoreLinksGooglePlayStoreEnabled: boolean(
      'app_store_links_google_play_store_enabled',
    ).default(false),
    appStoreLinksGooglePlayStoreBadgeId: uuid('app_store_links_google_play_store_badge_id'),
    appStoreLinksGooglePlayStoreLink: varchar('app_store_links_google_play_store_link'),
    copyrightText: varchar('copyright_text').default('© 2025 All rights reserved.'),
    isActive: boolean('is_active').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homepage_footer_app_store_links_apple_app_store_app_stor_idx').on(
      table.appStoreLinksAppleAppStoreBadgeId,
    ),
    index('homepage_footer_app_store_links_google_play_store_app_st_idx').on(
      table.appStoreLinksGooglePlayStoreBadgeId,
    ),
    index('homepage_footer_created_at_idx').on(table.createdAt),
    index('homepage_footer_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomepageFooterRelations = relations(payloadHomepageFooter, ({ one, many }) => ({
  appStoreLinksAppleAppStoreBadge: one(payloadMedia, {
    fields: [payloadHomepageFooter.appStoreLinksAppleAppStoreBadgeId],
    references: [payloadMedia.id],
  }),
  appStoreLinksGooglePlayStoreBadge: one(payloadMedia, {
    fields: [payloadHomepageFooter.appStoreLinksGooglePlayStoreBadgeId],
    references: [payloadMedia.id],
  }),
  payloadHomepageFooterAdditionalImages: many(payloadHomepageFooterAdditionalImages),
  payloadHomepageFooterAppStoreLinksOtherStores: many(
    payloadHomepageFooterAppStoreLinksOtherStores,
  ),
  payloadHomepageFooterFooterLinks: many(payloadHomepageFooterFooterLinks),
  payloadHomepageFooterSocialMediaLinks: many(payloadHomepageFooterSocialMediaLinks),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadHomepageFooterSchema = createInsertSchema(payloadHomepageFooter);
export const selectPayloadHomepageFooterSchema = createSelectSchema(payloadHomepageFooter);

export type PayloadHomepageFooter = typeof payloadHomepageFooter.$inferSelect;
export type NewPayloadHomepageFooter = typeof payloadHomepageFooter.$inferInsert;
