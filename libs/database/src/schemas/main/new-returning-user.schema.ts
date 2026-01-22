import { relations } from 'drizzle-orm';
import { index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const newReturningUserStatusEnum = pgEnum('returning_user_status', [
  'FEE_PENDING',
  'PAID',
  'REFUNDED',
]);

export const newReturningUsers = pgTable(
  'new_returning_users',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    returningUserStatus: newReturningUserStatusEnum('returning_user_status').default('FEE_PENDING'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('user_id_idx').on(table.userId)],
);

export const newReturningUsersRelations = relations(newReturningUsers, ({ one }) => ({
  user: one(users, {
    fields: [newReturningUsers.userId],
    references: [users.id],
  }),
}));

export const insertNewReturningUserSchema = createInsertSchema(newReturningUsers);
export const selectNewReturningUserSchema = createSelectSchema(newReturningUsers);

export type NewReturningUser = typeof newReturningUsers.$inferSelect;
export type NewReturningUserInsert = typeof newReturningUsers.$inferInsert;
