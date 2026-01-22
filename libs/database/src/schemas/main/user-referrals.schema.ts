import { relations } from 'drizzle-orm';
import { boolean, index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userReferrals = pgTable(
  'user_referrals',
  {
    id: uuid('id').primaryKey(),
    refereeId: uuid('referee_id').references(() => users.id),
    refereeName: varchar('referee_name', { length: 255 }).notNull(),
    refererId: uuid('referer_id')
      .notNull()
      .references(() => users.id),
    referralUrl: varchar('referral_url', { length: 255 }).notNull().unique(),
    urlExpiry: timestamp('url_expiry', { withTimezone: true }).notNull(),
    isReferralSuccess: boolean('is_referral_success').default(false),
    refereeRedeemed: timestamp('referee_redeemed', { withTimezone: true }),
    refererRedeemed: timestamp('referer_redeemed', { withTimezone: true }),
    refereeAwarded: boolean('referee_awarded').default(false),
    refererAwarded: boolean('referer_awarded').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('user_referrals_referee_id_idx').on(table.refereeId),
    index('user_referrals_referer_id_idx').on(table.refererId),
  ],
);

export const userReferralsRelations = relations(userReferrals, ({ one }) => ({
  referee: one(users, {
    fields: [userReferrals.refereeId],
    references: [users.id],
  }),
  referer: one(users, {
    fields: [userReferrals.refererId],
    references: [users.id],
  }),
}));

export const insertUserReferralSchema = createInsertSchema(userReferrals);
export const selectUserReferralSchema = createSelectSchema(userReferrals);

export type UserReferral = typeof userReferrals.$inferSelect;
export type NewUserReferral = typeof userReferrals.$inferInsert;
