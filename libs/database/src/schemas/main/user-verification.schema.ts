import { relations } from 'drizzle-orm';
import { index, integer, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const verificationTypeEnum = pgEnum('verification_type', [
  'PASSPORT',
  'DRIVERS_LICENSE',
  'ID_CARD',
]);
export const userVerifyStatusEnum = pgEnum('verify_status', ['PENDING', 'VERIFIED', 'REJECTED']);

export const userVerifications = pgTable(
  'user_verifications',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    verificationType: verificationTypeEnum('verification_type'),
    verifyStatus: userVerifyStatusEnum('verify_status').default('PENDING'),
    submittedAt: timestamp('submitted_at', { withTimezone: true }),
    verifiedAt: timestamp('verified_at', { withTimezone: true }),
    personalInfoChangeCount: integer('personal_info_change_count').default(0),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('idx_user_verifications_user_id').on(table.userId)],
);

export const userVerificationsRelations = relations(userVerifications, ({ one }) => ({
  user: one(users, {
    fields: [userVerifications.userId],
    references: [users.id],
  }),
}));

export const insertUserVerificationSchema = createInsertSchema(userVerifications);
export const selectUserVerificationSchema = createSelectSchema(userVerifications);

export type UserVerification = typeof userVerifications.$inferSelect;
export type NewUserVerification = typeof userVerifications.$inferInsert;
