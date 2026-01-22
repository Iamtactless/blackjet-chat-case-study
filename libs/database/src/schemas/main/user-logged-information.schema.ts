import { relations } from 'drizzle-orm';
import { decimal, index, pgTable, text, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { users } from './user.schema';

export const userLoggedInformation = pgTable(
  'user_logged_information',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    token: text('token'),
    refreshToken: varchar('refresh_token', { length: 255 }),
    firebaseDeviceToken: text('firebase_device_token'),
    platform: varchar('platform', { length: 255 }),
    deviceId: varchar('device_id', { length: 255 }),
    deviceName: varchar('device_name', { length: 255 }),
    ipv4: varchar('ipv4', { length: 45 }),
    ipv6: varchar('ipv6', { length: 45 }),
    latitude: decimal('latitude', { precision: 10, scale: 7 }),
    longitude: decimal('longitude', { precision: 10, scale: 7 }),
    city: varchar('city', { length: 100 }),
    country: varchar('country', { length: 100 }),
    timezone: varchar('timezone', { length: 50 }),
    loginAt: timestamp('login_at', { withTimezone: true }),
    logoutAt: timestamp('logout_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    cookie: varchar('cookie'),
  },
  table => [index('user_logged_info_user_id_idx').on(table.userId)],
);

export const userLoggedInformationRelations = relations(userLoggedInformation, ({ one }) => ({
  user: one(users, {
    fields: [userLoggedInformation.userId],
    references: [users.id],
  }),
}));

export const insertUserLoggedInformationSchema = createInsertSchema(userLoggedInformation);
export const selectUserLoggedInformationSchema = createSelectSchema(userLoggedInformation);

export type UserLoggedInformation = typeof userLoggedInformation.$inferSelect;
export type NewUserLoggedInformation = typeof userLoggedInformation.$inferInsert;
