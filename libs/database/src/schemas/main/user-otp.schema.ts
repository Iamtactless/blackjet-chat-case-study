import { relations } from 'drizzle-orm';
import { index, integer, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userOtp = pgTable(
  'user_otp',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id').references(() => users.id),
    otp: integer('otp').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('user_otp_user_id_idx').on(table.userId)],
);

export const userOtpRelations = relations(userOtp, ({ one }) => ({
  user: one(users, {
    fields: [userOtp.userId],
    references: [users.id],
  }),
}));

export const insertUserOtpSchema = createInsertSchema(userOtp);
export const selectUserOtpSchema = createSelectSchema(userOtp);

export type UserOtp = typeof userOtp.$inferSelect;
export type NewUserOtp = typeof userOtp.$inferInsert;
