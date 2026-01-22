import { relations } from 'drizzle-orm';
import { index, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { transactions } from './transactions.schema';
import { userPets } from './user-pet.schema';

export const petLiabilityTransactions = pgTable(
  'pet_liability_transactions',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    displayText: text('display_text'),
    petId: uuid('pet_id')
      .notNull()
      .references(() => userPets.id),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('pet_liability_transactions_transaction_id_idx').on(table.transactionId)],
);

export const petLiabilityTransactionsRelations = relations(petLiabilityTransactions, ({ one }) => ({
  transaction: one(transactions, {
    fields: [petLiabilityTransactions.transactionId],
    references: [transactions.id],
  }),
  pet: one(userPets, {
    fields: [petLiabilityTransactions.petId],
    references: [userPets.id],
  }),
}));

export const insertPetLiabilityTransactionSchema = createInsertSchema(petLiabilityTransactions);
export const selectPetLiabilityTransactionSchema = createSelectSchema(petLiabilityTransactions);

export type PetLiabilityTransaction = typeof petLiabilityTransactions.$inferSelect;
export type NewPetLiabilityTransaction = typeof petLiabilityTransactions.$inferInsert;
