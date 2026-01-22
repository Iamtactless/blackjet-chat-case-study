import { relations } from 'drizzle-orm';
import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const hellozaiCustomers = pgTable('hellozai_customers', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id').references(() => users.id),
  hellozaiCustomerId: varchar('hellozai_customer_id', { length: 50 }).notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const hellozaiCustomersRelations = relations(hellozaiCustomers, ({ one }) => ({
  user: one(users, {
    fields: [hellozaiCustomers.userId],
    references: [users.id],
  }),
}));

export const insertHellozaiCustomerSchema = createInsertSchema(hellozaiCustomers);
export const selectHellozaiCustomerSchema = createSelectSchema(hellozaiCustomers);

export type HellozaiCustomer = typeof hellozaiCustomers.$inferSelect;
export type NewHellozaiCustomer = typeof hellozaiCustomers.$inferInsert;
