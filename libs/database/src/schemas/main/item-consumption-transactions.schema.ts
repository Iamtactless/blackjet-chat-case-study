import { relations, sql } from 'drizzle-orm';
import { index, integer, pgTable, text, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { items, itemTypeEnum } from './items.schema';
import { personBookingUnits } from './person-booking-units.schema';
import { petBookingUnits } from './pet-booking-units.schema';
import { transactions } from './transactions.schema';

export const itemConsumptionTransactions = pgTable(
  'item_consumption_transactions',
  {
    id: uuid('id').primaryKey(),
    transactionId: uuid('transaction_id')
      .notNull()
      .references(() => transactions.id),
    displayText: text('display_text'),
    quantity: integer('quantity').notNull(),
    itemConsumedId: itemTypeEnum('item_consumed_id').references(() => items.id),
    itemAddedId: itemTypeEnum('item_added_id').references(() => items.id),
    personBookingUnitId: uuid('person_booking_unit_id').references(() => personBookingUnits.id, {
      onDelete: 'cascade',
    }),
    petBookingUnitId: uuid('pet_booking_unit_id').references(() => petBookingUnits.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
    reversedFromItemConsumptionTransactionId: uuid(
      'reversed_from_item_consumption_transaction_id',
    ).default(sql`NULL`),
    voidedAt: timestamp('voided_at', { withTimezone: true }).default(sql`NULL`),
  },
  table => [index('item_consumption_transactions_transaction_id_idx').on(table.transactionId)],
);

export const itemConsumptionTransactionsRelations = relations(
  itemConsumptionTransactions,
  ({ one }) => ({
    transaction: one(transactions, {
      fields: [itemConsumptionTransactions.transactionId],
      references: [transactions.id],
    }),
    itemConsumed: one(items, {
      fields: [itemConsumptionTransactions.itemConsumedId],
      references: [items.id],
    }),
    itemAdded: one(items, {
      fields: [itemConsumptionTransactions.itemAddedId],
      references: [items.id],
    }),
    petBookingUnit: one(petBookingUnits, {
      fields: [itemConsumptionTransactions.petBookingUnitId],
      references: [petBookingUnits.id],
    }),
    personBookingUnit: one(personBookingUnits, {
      fields: [itemConsumptionTransactions.personBookingUnitId],
      references: [personBookingUnits.id],
    }),
    reversedFromItemConsumptionTransaction: one(itemConsumptionTransactions, {
      fields: [itemConsumptionTransactions.reversedFromItemConsumptionTransactionId],
      references: [itemConsumptionTransactions.id],
    }),
  }),
);

export const insertItemConsumptionTransactionSchema = createInsertSchema(
  itemConsumptionTransactions,
);
export const selectItemConsumptionTransactionSchema = createSelectSchema(
  itemConsumptionTransactions,
);

export type ItemConsumptionTransaction = typeof itemConsumptionTransactions.$inferSelect;
export type NewItemConsumptionTransaction = typeof itemConsumptionTransactions.$inferInsert;
