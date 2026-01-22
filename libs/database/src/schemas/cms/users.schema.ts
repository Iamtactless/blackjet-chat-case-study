import { relations, sql } from 'drizzle-orm';
import {
  boolean,
  index,
  numeric,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadLockedDocumentsRels } from './payload-locked-documents-rels.schema';
import { payloadPreferencesRels } from './payload-preferences-rels.schema';
import { payloadUsersSessions } from './users-sessions.schema';

export const payloadUsers = payloadCmsSchema.table(
  'users',
  {
    id: uuid('id')
      .primaryKey()
      .default(sql`gen_random_uuid()`),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    enableAPIKey: boolean('enable_a_p_i_key'),
    apiKey: varchar('api_key'),
    apiKeyIndex: varchar('api_key_index'),
    email: varchar('email').notNull(),
    resetPasswordToken: varchar('reset_password_token'),
    resetPasswordExpiration: timestamp('reset_password_expiration', { withTimezone: true }),
    salt: varchar('salt'),
    hash: varchar('hash'),
    loginAttempts: numeric('login_attempts').default('0'),
    lockUntil: timestamp('lock_until', { withTimezone: true }),
  },
  table => [
    index('users_created_at_idx').on(table.createdAt),
    uniqueIndex('users_email_idx').on(table.email),
    index('users_updated_at_idx').on(table.updatedAt),
  ],
);

export const payloadUsersRelations = relations(payloadUsers, ({ one, many }) => ({
  payloadLockedDocumentsRels: many(payloadLockedDocumentsRels),
  payloadPreferencesRels: many(payloadPreferencesRels),
  payloadUsersSessions: many(payloadUsersSessions),
}));

export const insertPayloadUsersSchema = createInsertSchema(payloadUsers);
export const selectPayloadUsersSchema = createSelectSchema(payloadUsers);

export type PayloadUsers = typeof payloadUsers.$inferSelect;
export type NewPayloadUsers = typeof payloadUsers.$inferInsert;
