import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadLockedDocuments = payloadCmsSchema.table(
  'payload_locked_documents',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    globalSlug: varchar('global_slug'),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('payload_locked_documents_created_at_idx').on(table.createdAt),
    index('payload_locked_documents_global_slug_idx').on(table.globalSlug),
    index('payload_locked_documents_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadLockedDocumentsRelations = relations(
  payloadLockedDocuments,
  ({ one, many }) => ({
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadLockedDocumentsSchema = createInsertSchema(payloadLockedDocuments);
export const selectPayloadLockedDocumentsSchema = createSelectSchema(payloadLockedDocuments);

export type PayloadLockedDocuments = typeof payloadLockedDocuments.$inferSelect;
export type NewPayloadLockedDocuments = typeof payloadLockedDocuments.$inferInsert;
