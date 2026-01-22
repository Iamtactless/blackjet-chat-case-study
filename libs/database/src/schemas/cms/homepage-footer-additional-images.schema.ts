import { relations } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomepageFooter } from './homepage-footer.schema';
import { payloadMedia } from './media.schema';

export const payloadHomepageFooterAdditionalImages = payloadCmsSchema.table(
  'homepage_footer_additional_images',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    name: varchar('name').notNull(),
    imageId: uuid('image_id').notNull(),
    link: varchar('link'),
    alt: varchar('alt'),
  },
  table => [
    index('homepage_footer_additional_images_image_idx').on(table.imageId),
    index('homepage_footer_additional_images_order_idx').on(table.order),
    index('homepage_footer_additional_images_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomepageFooterAdditionalImagesRelations = relations(
  payloadHomepageFooterAdditionalImages,
  ({ one, many }) => ({
    parent: one(payloadHomepageFooter, {
      fields: [payloadHomepageFooterAdditionalImages.parentId],
      references: [payloadHomepageFooter.id],
    }),
    image: one(payloadMedia, {
      fields: [payloadHomepageFooterAdditionalImages.imageId],
      references: [payloadMedia.id],
    }),
  }),
);

export const insertPayloadHomepageFooterAdditionalImagesSchema = createInsertSchema(
  payloadHomepageFooterAdditionalImages,
);
export const selectPayloadHomepageFooterAdditionalImagesSchema = createSelectSchema(
  payloadHomepageFooterAdditionalImages,
);

export type PayloadHomepageFooterAdditionalImages =
  typeof payloadHomepageFooterAdditionalImages.$inferSelect;
export type NewPayloadHomepageFooterAdditionalImages =
  typeof payloadHomepageFooterAdditionalImages.$inferInsert;
