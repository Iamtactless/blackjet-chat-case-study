import { relations } from 'drizzle-orm';
import { index, json, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { financialTransactions } from './financial-transactions.schema';

export const hellozaiLogs = pgTable(
  'hellozai_logs',
  {
    id: uuid('id').primaryKey(),
    financialTransactionId: uuid('financial_transaction_id')
      .references(() => financialTransactions.id)
      .notNull(),
    hellozaiTransactionId: varchar('hellozai_transaction_id'),
    hellozaiData: json('hellozai_data'),
    hellozaiStatusCode: varchar('hellozai_status_code', { length: 50 }),
    hellozaiPaymentStatus: varchar('hellozai_payment_status', { length: 50 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  },
  table => [index('hellozai_logs_financial_transaction_id_idx').on(table.financialTransactionId)],
);

export const hellozaiLogsRelations = relations(hellozaiLogs, ({ one }) => ({
  financialTransaction: one(financialTransactions, {
    fields: [hellozaiLogs.financialTransactionId],
    references: [financialTransactions.id],
  }),
}));

export const insertHellozaiLogSchema = createInsertSchema(hellozaiLogs);
export const selectHellozaiLogSchema = createSelectSchema(hellozaiLogs);

export type HellozaiLog = typeof hellozaiLogs.$inferSelect;
export type NewHellozaiLog = typeof hellozaiLogs.$inferInsert;
