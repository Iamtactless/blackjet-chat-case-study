import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userIndustries = pgTable(
  'user_industries',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    industry: varchar('industry', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_industries_user_id_idx').on(table.userId)],
);

// Because the previous user industries schema named as `userIndustriesData`,
// so we need to export the `userIndustriesData` to keep the backward compatibility
export const userIndustriesData = userIndustries;

export const userIndustriesRelations = relations(userIndustries, ({ one }) => ({
  user: one(users, {
    fields: [userIndustries.userId],
    references: [users.id],
  }),
}));

export const insertUserIndustrySchema = createInsertSchema(userIndustries);
export const selectUserIndustrySchema = createSelectSchema(userIndustries);

export type UserIndustry = typeof userIndustries.$inferSelect;
export type NewUserIndustry = typeof userIndustries.$inferInsert;
