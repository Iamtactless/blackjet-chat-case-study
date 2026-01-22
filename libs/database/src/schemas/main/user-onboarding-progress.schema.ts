import { relations } from 'drizzle-orm';
import { boolean, index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userOnboardingProgress = pgTable(
  'user_onboarding_progress',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    isEmailFieldCompleted: boolean('is_email_field_completed').default(false),
    isPhoneFieldCompleted: boolean('is_phone_field_completed').default(false),
    isInformationPageCompleted: boolean('is_information_page_completed').default(false),
    isMembershipPaymentPageCompleted: boolean('is_membership_payment_page_completed').default(
      false,
    ),
    onboardStatus: boolean('onboard_status').default(false),
    privacyPolicyTermsOfUse: boolean('privacy_policy_terms_of_use').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('user_onboarding_progress_user_id_idx').on(table.userId)],
);

export const userOnboardingProgressRelations = relations(userOnboardingProgress, ({ one }) => ({
  user: one(users, {
    fields: [userOnboardingProgress.userId],
    references: [users.id],
  }),
}));

export const insertUserOnboardingProgressSchema = createInsertSchema(userOnboardingProgress);
export const selectUserOnboardingProgressSchema = createSelectSchema(userOnboardingProgress);

export type UserOnboardingProgress = typeof userOnboardingProgress.$inferSelect;
export type NewUserOnboardingProgress = typeof userOnboardingProgress.$inferInsert;
