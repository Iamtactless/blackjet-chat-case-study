import { relations } from 'drizzle-orm';
import { index, integer, pgEnum, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';
import { transactions } from './transactions.schema';

export const awardTypeEnum = pgEnum('award_type', ['MEMBERSHIP', 'REFERRAL']);

export const awardsTransactions = pgTable(
  'awards_transactions',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    type: awardTypeEnum('type').notNull().default('MEMBERSHIP'),
    displayText: text('display_text'),
    quantity: integer('quantity').notNull(),
    itemId: itemTypeEnum('item_id')
      .notNull()
      .references(() => items.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('awards_transactions_transaction_id_idx').on(table.transactionId)],
);

export const awardsTransactionsRelations = relations(awardsTransactions, ({ one }) => ({
  transaction: one(transactions, {
    fields: [awardsTransactions.transactionId],
    references: [transactions.id],
  }),
  item: one(items, {
    fields: [awardsTransactions.itemId],
    references: [items.id],
  }),
}));

export const insertAwardTransactionSchema = createInsertSchema(awardsTransactions);
export const selectAwardTransactionSchema = createSelectSchema(awardsTransactions);

export type AwardTransaction = typeof awardsTransactions.$inferSelect;
export type NewAwardTransaction = typeof awardsTransactions.$inferInsert;
