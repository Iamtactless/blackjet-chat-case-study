import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const publicUserLoggedInformations = pgTable(
  'public_user_logged_informations',
  {
    id: uuid('id').primaryKey(),
    publicUserIdentifier: varchar('public_user_identifier', { length: 255 }).notNull(),
    cookie: uuid('cookie'),
    platform: varchar('platform', { length: 100 }),
    deviceId: varchar('device_id', { length: 255 }),
    deviceName: varchar('device_name', { length: 255 }),
    firebaseDeviceToken: varchar('firebase_device_token', { length: 255 }),
    ipv4: varchar('ipv4', { length: 45 }),
    ipv6: varchar('ipv6', { length: 45 }),
    visitedAt: timestamp('visited_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_public_user_logged_informations_public_user_identifier').on(
      table.publicUserIdentifier,
    ),
    index('idx_public_user_logged_informations_cookie').on(table.cookie),
    index('idx_public_user_logged_informations_firebase_device_token').on(
      table.firebaseDeviceToken,
    ),
    index('idx_public_user_logged_informations_device_id').on(table.deviceId),
    index('idx_public_user_logged_informations_visited_at').on(table.visitedAt),
  ],
);

export const insertPublicUserLoggedInformationSchema = createInsertSchema(
  publicUserLoggedInformations,
);
export const selectPublicUserLoggedInformationSchema = createSelectSchema(
  publicUserLoggedInformations,
);

export type PublicUserLoggedInformation = typeof publicUserLoggedInformations.$inferSelect;
export type NewPublicUserLoggedInformation = typeof publicUserLoggedInformations.$inferInsert;
