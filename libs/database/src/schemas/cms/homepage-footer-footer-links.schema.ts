import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooter } from './homepage-footer.schema';

export const payloadHomepageFooterFooterLinks = payloadCmsSchema.table(
  'homepage_footer_footer_links',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    category: varchar('category'),
    text: varchar('text').notNull(),
    url: varchar('url').notNull(),
    openInNewTab: boolean('open_in_new_tab').default(false),
  },
  table => [
    index('homepage_footer_footer_links_order_idx').on(table.order),
    index('homepage_footer_footer_links_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomepageFooterFooterLinksRelations = relations(
  payloadHomepageFooterFooterLinks,
  ({ one, many }) => ({
    parent: one(payloadHomepageFooter, {
      fields: [payloadHomepageFooterFooterLinks.parentId],
      references: [payloadHomepageFooter.id],
    }),
  }),
);

export const insertPayloadHomepageFooterFooterLinksSchema = createInsertSchema(
  payloadHomepageFooterFooterLinks,
);
export const selectPayloadHomepageFooterFooterLinksSchema = createSelectSchema(
  payloadHomepageFooterFooterLinks,
);

export type PayloadHomepageFooterFooterLinks = typeof payloadHomepageFooterFooterLinks.$inferSelect;
export type NewPayloadHomepageFooterFooterLinks =
  typeof payloadHomepageFooterFooterLinks.$inferInsert;
