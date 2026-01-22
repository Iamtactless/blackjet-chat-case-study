import { relations } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooter } from './homepage-footer.schema';
import { payloadMedia } from './media.schema';

export const payloadHomepageFooterAppStoreLinksOtherStores = payloadCmsSchema.table(
  'homepage_footer_app_store_links_other_stores',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    storeName: varchar('store_name').notNull(),
    badgeId: uuid('badge_id'),
    link: varchar('link').notNull(),
  },
  table => [
    index('homepage_footer_app_store_links_other_stores_badge_idx').on(table.badgeId),
    index('homepage_footer_app_store_links_other_stores_order_idx').on(table.order),
    index('homepage_footer_app_store_links_other_stores_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomepageFooterAppStoreLinksOtherStoresRelations = relations(
  payloadHomepageFooterAppStoreLinksOtherStores,
  ({ one, many }) => ({
    parent: one(payloadHomepageFooter, {
      fields: [payloadHomepageFooterAppStoreLinksOtherStores.parentId],
      references: [payloadHomepageFooter.id],
    }),
    badge: one(payloadMedia, {
      fields: [payloadHomepageFooterAppStoreLinksOtherStores.badgeId],
      references: [payloadMedia.id],
    }),
  }),
);

export const insertPayloadHomepageFooterAppStoreLinksOtherStoresSchema = createInsertSchema(
  payloadHomepageFooterAppStoreLinksOtherStores,
);
export const selectPayloadHomepageFooterAppStoreLinksOtherStoresSchema = createSelectSchema(
  payloadHomepageFooterAppStoreLinksOtherStores,
);

export type PayloadHomepageFooterAppStoreLinksOtherStores =
  typeof payloadHomepageFooterAppStoreLinksOtherStores.$inferSelect;
export type NewPayloadHomepageFooterAppStoreLinksOtherStores =
  typeof payloadHomepageFooterAppStoreLinksOtherStores.$inferInsert;
