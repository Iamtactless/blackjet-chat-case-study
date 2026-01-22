import { relations } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';

// customer_service_signatures table
export const customerServiceSignatures = pgTable(
  'customer_service_signatures',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    signature: text('signature').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('customer_service_signatures_admin_id_idx').on(table.adminId)],
);

export const customerServiceSignaturesRelations = relations(
  customerServiceSignatures,
  ({ one }) => ({
    admin: one(admins, {
      fields: [customerServiceSignatures.adminId],
      references: [admins.id],
    }),
  }),
);

export const insertCustomerServiceSignatureSchema = createInsertSchema(customerServiceSignatures);
export const selectCustomerServiceSignatureSchema = createSelectSchema(customerServiceSignatures);

export type CustomerServiceSignature = typeof customerServiceSignatures.$inferSelect;
export type NewCustomerServiceSignature = typeof customerServiceSignatures.$inferInsert;
