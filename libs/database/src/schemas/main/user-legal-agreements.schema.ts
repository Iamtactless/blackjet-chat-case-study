import { relations } from 'drizzle-orm';
import { pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const agreementTypeEnum = pgEnum('agreement_type', [
  'TERMS_OF_USE',
  'REFERRAL_TERMS_AND_CONDITIONS',
  'MEMBERSHIP_AGREEMENT',
  'CONDITIONS_OF_CARRIAGE',
]);

export const userLegalAgreements = pgTable('user_legal_agreements', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id')
    .notNull()
    .references(() => users.id),
  agreementType: agreementTypeEnum('agreement_type').notNull(),
  agreedAt: timestamp('agreed_at', { withTimezone: true }).notNull().defaultNow(),
});

export const userLegalAgreementsRelations = relations(userLegalAgreements, ({ one }) => ({
  user: one(users, {
    fields: [userLegalAgreements.userId],
    references: [users.id],
  }),
}));

export const insertUserLegalAgreementSchema = createInsertSchema(userLegalAgreements);
export const selectUserLegalAgreementSchema = createSelectSchema(userLegalAgreements);

export type UserLegalAgreement = typeof userLegalAgreements.$inferSelect;
export type NewUserLegalAgreement = typeof userLegalAgreements.$inferInsert;
