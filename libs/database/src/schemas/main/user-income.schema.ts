import { relations } from 'drizzle-orm';
import { index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userIncomes = pgTable(
  'user_incomes',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    annualIncome: integer('annual_income'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_incomes_user_id_idx').on(table.userId)],
);

// Because the previous user incomes schema named as `userIncomesData`,
// so we need to export the `userIncomesData` to keep the backward compatibility
export const userIncomesData = userIncomes;

export const userIncomesRelations = relations(userIncomes, ({ one }) => ({
  user: one(users, {
    fields: [userIncomes.userId],
    references: [users.id],
  }),
}));

export const insertUserIncomeSchema = createInsertSchema(userIncomes);
export const selectUserIncomeSchema = createInsertSchema(userIncomes);

export type UserIncome = typeof userIncomes.$inferSelect;
export type NewUserIncome = typeof userIncomes.$inferInsert;
