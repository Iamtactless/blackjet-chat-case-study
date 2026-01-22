import { index, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const policyEnum = pgEnum('policy_type', ['BANNED', 'ALPHAID', 'AUSPHONE', 'USAPHONE']);

export const countrySendingPolicies = pgTable(
  'country_sending_policies',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    countryCode: varchar('country_code', { length: 255 }).notNull(),
    policy: policyEnum('policy').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('country_code_idx').on(table.countryCode)],
);

export const insertCountrySendingPolicySchema = createInsertSchema(countrySendingPolicies);
export const selectCountrySendingPolicySchema = createSelectSchema(countrySendingPolicies);

export type CountrySendingPolicy = typeof countrySendingPolicies.$inferSelect;
export type NewCountrySendingPolicy = typeof countrySendingPolicies.$inferInsert;
