import { relations } from 'drizzle-orm';
import { boolean, index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const displayPreferencesEnum = pgEnum('display_preferences', ['DEFAULT', 'DARK', 'LIGHT']);

export const userPreferences = pgTable(
  'user_preferences',
  {
    id: uuid('id').primaryKey(),
    userId: uuid('user_id')
      .references(() => users.id)
      .notNull(),
    pushNotifications: boolean('push_notifications').default(false),
    locationFeature: boolean('location_feature').default(false),
    syncFlightWithCalendar: boolean('sync_flight_with_calendar').default(false),
    automaticInvoiceToEmail: boolean('automatic_invoice_to_email').default(true),
    displayPreferences: displayPreferencesEnum('display_preferences').default('DEFAULT'),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('user_preferences_user_id_idx').on(table.userId)],
);

export const userPreferencesRelations = relations(userPreferences, ({ one }) => ({
  user: one(users, {
    fields: [userPreferences.userId],
    references: [users.id],
  }),
}));

export const insertUserPreferenceSchema = createInsertSchema(userPreferences);
export const selectUserPreferenceSchema = createSelectSchema(userPreferences);

export type UserPreference = typeof userPreferences.$inferSelect;
export type NewUserPreference = typeof userPreferences.$inferInsert;
