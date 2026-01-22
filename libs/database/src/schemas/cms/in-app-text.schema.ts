import { relations, sql } from 'drizzle-orm';
import { boolean, index, timestamp, uniqueIndex, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadInAppText = payloadCmsSchema.table(
  'in_app_text',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label').notNull(),
    title: varchar('title').notNull(),
    content: varchar('content').notNull(),
    isActive: boolean('is_active').default(true),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex('in_app_text_label_idx').on(table.label),
    index('in_app_text_updated_at_idx').on(table.updatedAt),
    index('in_app_text_created_at_idx').on(table.createdAt),
  ],
);

export const payloadInAppTextRelations = relations(payloadInAppText, ({ one, many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
}));

export const insertPayloadInAppTextSchema = createInsertSchema(payloadInAppText);
export const selectPayloadInAppTextSchema = createSelectSchema(payloadInAppText);

export type PayloadInAppText = typeof payloadInAppText.$inferSelect;
export type NewPayloadInAppText = typeof payloadInAppText.$inferInsert;
