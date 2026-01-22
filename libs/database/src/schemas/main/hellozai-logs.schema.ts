import { relations } from 'drizzle-orm';
import { json, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { financialTransactions } from './financial-transactions.schema';

export const hellozaiLogs = pgTable('hellozai_logs', {
  id: uuid('id').primaryKey(),
  financialTransactionId: uuid('financial_transaction_id').references(
    () => financialTransactions.id,
    {
      onDelete: 'cascade',
    },
  ),
  hellozaiTransactionId: uuid('hellozai_transaction_id').notNull(),
  hellozaiData: json('hellozai_data'),
  hellozaiStatusCode: varchar('hellozai_status_code'),
  hellozaiPaymentStatus: varchar('hellozai_payment_status'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
});

export const hellozaiLogsRelations = relations(hellozaiLogs, ({ one }) => ({
  financialTransaction: one(financialTransactions, {
    fields: [hellozaiLogs.financialTransactionId],
    references: [financialTransactions.id],
  }),
}));

export const insertHellozaiLogsSchema = createInsertSchema(hellozaiLogs);
export const selectHellozaiLogsSchema = createSelectSchema(hellozaiLogs);

export type HellozaiLogs = typeof hellozaiLogs.$inferSelect;
export type NewHellozaiLogs = typeof hellozaiLogs.$inferInsert;
