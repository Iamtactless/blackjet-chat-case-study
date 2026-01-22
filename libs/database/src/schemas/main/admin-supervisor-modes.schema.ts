import { relations } from 'drizzle-orm';
import { boolean, index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { admins } from './admins.schema';

export const adminSupervisorModes = pgTable(
  'admin_supervisor_modes',
  {
    id: uuid('id').primaryKey(),
    adminId: uuid('admin_id')
      .notNull()
      .unique()
      .references(() => admins.id),
    isActive: boolean('is_active').notNull().default(false),
    activatedAt: timestamp('activated_at', { withTimezone: true }),
    deactivatedAt: timestamp('deactivated_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_admin_supervisor_modes_admin_id').on(table.adminId),
    index('idx_admin_supervisor_modes_is_active').on(table.isActive),
  ],
);

export const adminSupervisorModesRelations = relations(adminSupervisorModes, ({ one }) => ({
  admin: one(admins, {
    fields: [adminSupervisorModes.adminId],
    references: [admins.id],
  }),
}));

export const insertAdminSupervisorModeSchema = createInsertSchema(adminSupervisorModes);
export const selectAdminSupervisorModeSchema = createSelectSchema(adminSupervisorModes);

export type AdminSupervisorMode = typeof adminSupervisorModes.$inferSelect;
export type NewAdminSupervisorMode = typeof adminSupervisorModes.$inferInsert;
