import { relations } from 'drizzle-orm';
import { index, integer, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadUsers } from './users.schema';

export const payloadUsersSessions = payloadCmsSchema.table(
  'users_sessions',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    createdAt: timestamp('created_at', { withTimezone: true }),
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  table => [
    index('users_sessions_order_idx').on(table.order),
    index('users_sessions_parent_id_idx').on(table.parentId),
  ],
);

export const payloadUsersSessionsRelations = relations(payloadUsersSessions, ({ one, many }) => ({
  parent: one(payloadUsers, {
    fields: [payloadUsersSessions.parentId],
    references: [payloadUsers.id],
  }),
}));

export const insertPayloadUsersSessionsSchema = createInsertSchema(payloadUsersSessions);
export const selectPayloadUsersSessionsSchema = createSelectSchema(payloadUsersSessions);

export type PayloadUsersSessions = typeof payloadUsersSessions.$inferSelect;
export type NewPayloadUsersSessions = typeof payloadUsersSessions.$inferInsert;
