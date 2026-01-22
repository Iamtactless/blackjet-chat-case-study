import { relations, sql } from 'drizzle-orm';
import { boolean, index, pgEnum, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';
import { sessions } from './sessions.schema';

export const adminSessionAccessType = pgEnum('admin_session_access_type', [
  'CURRENT',
  'PAST',
  'SUPERVISOR',
]);

export const adminSessionAccess = pgTable(
  'admin_session_access',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .references(() => admins.id, { onDelete: 'cascade' }),
    sessionId: uuid('session_id').references(() => sessions.id),
    joinedAt: timestamp('joined_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    leftAt: timestamp('left_at', { withTimezone: true }),
    accessType: adminSessionAccessType('access_type').notNull(),
    canAccessMessages: boolean('can_access_messages').notNull().default(false),
  },
  table => [
    index('admin_session_access_admin_id_index').on(table.adminId),
    index('admin_session_access_session_id_index').on(table.sessionId),
    index('admin_session_access_access_type_index').on(table.accessType),
    index('admin_session_access_joined_at_index').on(table.joinedAt),
    index('admin_session_access_left_at_index').on(table.leftAt),
  ],
);

export const adminSessionAccessRelations = relations(adminSessionAccess, ({ one }) => ({
  admin: one(admins, {
    fields: [adminSessionAccess.adminId],
    references: [admins.id],
  }),
  session: one(sessions, {
    fields: [adminSessionAccess.sessionId],
    references: [sessions.id],
  }),
}));

export const insertAdminSessionAccessSchema = createInsertSchema(adminSessionAccess);
export const selectAdminSessionAccessSchema = createSelectSchema(adminSessionAccess);

export type AdminSessionAccess = typeof adminSessionAccess.$inferSelect;
export type NewAdminSessionAccess = typeof adminSessionAccess.$inferInsert;
