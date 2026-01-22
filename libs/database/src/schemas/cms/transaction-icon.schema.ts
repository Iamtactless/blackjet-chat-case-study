import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';
import { payloadMedia } from './media.schema';

export const payloadTransactionIcon = payloadCmsSchema.table(
  'transaction_icon',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    label: varchar('label').notNull(),
    assetId: uuid('asset_id').notNull(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    index('transaction_icon_asset_idx').on(table.assetId),
    index('transaction_icon_updated_at_idx').on(table.updatedAt),
    index('transaction_icon_created_at_idx').on(table.createdAt),
  ],
);

export const payloadTransactionIconRelations = relations(
  payloadTransactionIcon,
  ({ one, many }) => ({
    asset: one(payloadMedia, {
      fields: [payloadTransactionIcon.assetId],
      references: [payloadMedia.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadTransactionIconSchema = createInsertSchema(payloadTransactionIcon);
export const selectPayloadTransactionIconSchema = createSelectSchema(payloadTransactionIcon);

export type PayloadTransactionIcon = typeof payloadTransactionIcon.$inferSelect;
export type NewPayloadTransactionIcon = typeof payloadTransactionIcon.$inferInsert;
