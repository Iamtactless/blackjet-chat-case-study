import { relations, sql } from 'drizzle-orm';
import { index, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadMedia } from './media.schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';

export const payloadIdentityVerificationResponseIcon = payloadCmsSchema.table(
  'identity_verification_response_icon',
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
    index('identity_verification_response_icon_asset_idx').on(table.assetId),
    index('identity_verification_response_icon_created_at_idx').on(table.createdAt),
    index('identity_verification_response_icon_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadIdentityVerificationResponseIconRelations = relations(
  payloadIdentityVerificationResponseIcon,
  ({ one, many }) => ({
    asset: one(payloadMedia, {
      fields: [payloadIdentityVerificationResponseIcon.assetId],
      references: [payloadMedia.id],
    }),
    payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  }),
);

export const insertPayloadIdentityVerificationResponseIconSchema = createInsertSchema(
  payloadIdentityVerificationResponseIcon,
);
export const selectPayloadIdentityVerificationResponseIconSchema = createSelectSchema(
  payloadIdentityVerificationResponseIcon,
);

export type PayloadIdentityVerificationResponseIcon =
  typeof payloadIdentityVerificationResponseIcon.$inferSelect;
export type NewPayloadIdentityVerificationResponseIcon =
  typeof payloadIdentityVerificationResponseIcon.$inferInsert;
