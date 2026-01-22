import { relations, sql } from 'drizzle-orm';
import { boolean, index, pgEnum, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadMedia } from './media.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const homepageHeaderButtonStyleEnum = pgEnum('homepage_header_button_style', [
  'primary',
  'secondary',
  'outline',
]);

export const payloadHomepageHeader = payloadCmsSchema.table(
  'homepage_header',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    title: varchar('title').notNull(),
    imageId: uuid('image_id'),
    buttonEnabled: boolean('button_enabled').default(true),
    buttonText: varchar('button_text'),
    buttonLink: varchar('button_link'),
    buttonStyle: homepageHeaderButtonStyleEnum('button_style').default('primary'),
    buttonOpenInNewTab: boolean('button_open_in_new_tab').default(false),
    isActive: boolean('is_active').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('homepage_header_created_at_idx').on(table.createdAt),
    index('homepage_header_image_idx').on(table.imageId),
    index('homepage_header_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadHomepageHeaderRelations = relations(payloadHomepageHeader, ({ one, many }) => ({
  image: one(payloadMedia, {
    fields: [payloadHomepageHeader.imageId],
    references: [payloadMedia.id],
  }),
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadHomepageHeaderSchema = createInsertSchema(payloadHomepageHeader);
export const selectPayloadHomepageHeaderSchema = createSelectSchema(payloadHomepageHeader);

export type PayloadHomepageHeader = typeof payloadHomepageHeader.$inferSelect;
export type NewPayloadHomepageHeader = typeof payloadHomepageHeader.$inferInsert;
