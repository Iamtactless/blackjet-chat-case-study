import { relations } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';
import { memberships } from './memberships.schema';
import { transactions } from './transactions.schema';

export const complementaryTransactions = pgTable(
  'complementary_transactions',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    displayText: text('display_text'),
    quantity: integer('quantity').notNull(),
    itemId: itemTypeEnum('item_id').references(() => items.id),
    membershipId: uuid('membership_id').references(() => memberships.id),
    adminNotes: text('admin_notes'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('complementary_transactions_transaction_id_idx').on(table.transactionId)],
);

export const complementaryTransactionsRelations = relations(
  complementaryTransactions,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [complementaryTransactions.transactionId],
      references: [transactions.id],
    }),
    item: one(items, {
      fields: [complementaryTransactions.itemId],
      references: [items.id],
    }),
    membership: one(memberships, {
      fields: [complementaryTransactions.membershipId],
      references: [memberships.id],
    }),
  }),
);

export const insertComplementaryTransactionSchema = createInsertSchema(complementaryTransactions);
export const selectComplementaryTransactionSchema = createSelectSchema(complementaryTransactions);

export type ComplementaryTransaction = typeof complementaryTransactions.$inferSelect;
export type NewComplementaryTransaction = typeof complementaryTransactions.$inferInsert;
