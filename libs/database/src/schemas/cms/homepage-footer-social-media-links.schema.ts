import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooter } from './homepage-footer.schema';
import { payloadMedia } from './media.schema';

export const payloadHomepageFooterSocialMediaLinks = payloadCmsSchema.table(
  'homepage_footer_social_media_links',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    platform: varchar('platform').notNull(),
    iconId: uuid('icon_id'),
    link: varchar('link').notNull(),
    openInNewTab: boolean('open_in_new_tab').default(true),
  },
  table => [
    index('homepage_footer_social_media_links_icon_idx').on(table.iconId),
    index('homepage_footer_social_media_links_order_idx').on(table.order),
    index('homepage_footer_social_media_links_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomepageFooterSocialMediaLinksRelations = relations(
  payloadHomepageFooterSocialMediaLinks,
  ({ one, many }) => ({
    parent: one(payloadHomepageFooter, {
      fields: [payloadHomepageFooterSocialMediaLinks.parentId],
      references: [payloadHomepageFooter.id],
    }),
    icon: one(payloadMedia, {
      fields: [payloadHomepageFooterSocialMediaLinks.iconId],
      references: [payloadMedia.id],
    }),
  }),
);

export const insertPayloadHomepageFooterSocialMediaLinksSchema = createInsertSchema(
  payloadHomepageFooterSocialMediaLinks,
);
export const selectPayloadHomepageFooterSocialMediaLinksSchema = createSelectSchema(
  payloadHomepageFooterSocialMediaLinks,
);

export type PayloadHomepageFooterSocialMediaLinks =
  typeof payloadHomepageFooterSocialMediaLinks.$inferSelect;
export type NewPayloadHomepageFooterSocialMediaLinks =
  typeof payloadHomepageFooterSocialMediaLinks.$inferInsert;
