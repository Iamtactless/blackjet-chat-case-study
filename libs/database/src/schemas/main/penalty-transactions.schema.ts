import { relations, sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';
import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';
import { transactions } from './transactions.schema';

export const penaltyTransactions = pgTable(
  'penalty_transactions',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    displayText: text('display_text'),
    itemInPenaltyId: itemTypeEnum('item_in_penality_id')
      .notNull()
      .references(() => items.id),
    personBookingUnitId: uuid('person_booking_unit_id').references(() => personBookingUnits.id, {
      onDelete: 'cascade',
    }),
    petBookingUnitId: uuid('pet_booking_unit_id').references(() => petBookingUnits.id, {
      onDelete: 'cascade',
    }),
    resetVoucherQuantityRequired: integer('reset_voucher_quantity_required'),
    resetVoucherQuantityConsumed: integer('reset_voucher_quantity_consumed'),
    reversedFromPenaltyTransactionId: uuid('reversed_from_penalty_transaction_id').default(
      sql`NULL`,
    ),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [index('penalty_transactions_transaction_id_idx').on(table.transactionId)],
);

// Step 2: Add the foreign key separately
export const penaltyTransactionsRelations = relations(penaltyTransactions, ({ one }) => ({
  transaction: one(transactions, {
    fields: [penaltyTransactions.transactionId],
    references: [transactions.id],
  }),
  item: one(items, {
    fields: [penaltyTransactions.itemInPenaltyId],
    references: [items.id],
  }),
  reversedFrom: one(penaltyTransactions, {
    fields: [penaltyTransactions.reversedFromPenaltyTransactionId],
    references: [penaltyTransactions.id],
  }),
  petBookingUnit: one(petBookingUnits, {
    fields: [penaltyTransactions.petBookingUnitId],
    references: [petBookingUnits.id],
  }),
  personBookingUnit: one(personBookingUnits, {
    fields: [penaltyTransactions.personBookingUnitId],
    references: [personBookingUnits.id],
  }),
}));

export const insertPenaltyTransactionSchema = createInsertSchema(penaltyTransactions);
export const selectPenaltyTransactionSchema = createSelectSchema(penaltyTransactions);

export type PenaltyTransaction = typeof penaltyTransactions.$inferSelect;
export type NewPenaltyTransaction = typeof penaltyTransactions.$inferInsert;
