import { relations, sql } from 'drizzle-orm';
import { index, json, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';

export const otpPurposeEnum = pgEnum('otp_purpose', [
  'PASSWORD_RESET',
  'TWO_FACTOR_AUTHENTICATION',
  'LOGIN',
]);

export const adminOtps = pgTable(
  'admin_otps',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    otpHash: varchar('otp_hash', { length: 255 }).notNull(),
    purpose: otpPurposeEnum('purpose').notNull(),
    clientMetadata: json('client_metadata'),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
    usedAt: timestamp('used_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [
    index('admin_otps_admin_id_index').on(table.adminId),
    index('admin_otps_purpose_index').on(table.purpose),
    index('admin_otps_expires_at_index').on(table.expiresAt),
  ],
);

export const adminOtpsRelations = relations(adminOtps, ({ one }) => ({
  admin: one(admins, {
    fields: [adminOtps.adminId],
    references: [admins.id],
  }),
}));

export const insertAdminOtpSchema = createInsertSchema(adminOtps);
export const selectAdminOtpSchema = createSelectSchema(adminOtps);

export type AdminOtp = typeof adminOtps.$inferSelect;
export type NewAdminOtp = typeof adminOtps.$inferInsert;
