import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userProfessionsData = pgTable(
  'user_professions_data',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    occupation: varchar('occupation', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_professions_user_id_idx').on(table.userId)],
);

export const userProfessionsDataRelations = relations(userProfessionsData, ({ one }) => ({
  user: one(users, {
    fields: [userProfessionsData.userId],
    references: [users.id],
  }),
}));

export const insertUserProfessionSchema = createInsertSchema(userProfessionsData);
export const selectUserProfessionSchema = createSelectSchema(userProfessionsData);

export type UserProfession = typeof userProfessionsData.$inferSelect;
export type NewUserProfession = typeof userProfessionsData.$inferInsert;
