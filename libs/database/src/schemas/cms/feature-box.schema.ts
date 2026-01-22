import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadFeatureBox = payloadCmsSchema.table(
  'feature_box',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label'),
    title: varchar('title').notNull(),
    body: varchar('body').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('feature_box_updated_at_idx').on(table.updatedAt),
    index('feature_box_created_at_idx').on(table.createdAt),
  ],
);

export const payloadFeatureBoxRelations = relations(payloadFeatureBox, ({ one, many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadFeatureBoxSchema = createInsertSchema(payloadFeatureBox);
export const selectPayloadFeatureBoxSchema = createSelectSchema(payloadFeatureBox);

export type PayloadFeatureBox = typeof payloadFeatureBox.$inferSelect;
export type NewPayloadFeatureBox = typeof payloadFeatureBox.$inferInsert;
