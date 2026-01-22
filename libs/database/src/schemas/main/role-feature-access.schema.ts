import { relations, sql } from 'drizzle-orm';
import { pgEnum, pgTable, primaryKey, timestamp, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { features } from './features.schema';
import { roles } from './roles.schema';

export const rolePermissionEnum = pgEnum('role_permission', ['read', 'write', 'null']);

export const roleFeatureAccess = pgTable(
  'role_feature_access',
  {
    roleId: varchar('role_id')
      .notNull()
      .references(() => roles.id, { onDelete: 'cascade' }),
    featureId: varchar('feature_id')
      .notNull()
      .references(() => features.id, { onDelete: 'cascade' }),
    permission: rolePermissionEnum('permission').notNull().default('null'),
    assignedAt: timestamp('assigned_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [primaryKey({ columns: [table.roleId, table.featureId] })],
);

export const roleFeatureAccessRelations = relations(roleFeatureAccess, ({ one }) => ({
  role: one(roles, {
    fields: [roleFeatureAccess.roleId],
    references: [roles.id],
  }),
  feature: one(features, {
    fields: [roleFeatureAccess.featureId],
    references: [features.id],
  }),
}));

export const insertRoleFeatureAccessSchema = createInsertSchema(roleFeatureAccess);
export const selectRoleFeatureAccessSchema = createSelectSchema(roleFeatureAccess);

export type RoleFeatureAccess = typeof roleFeatureAccess.$inferSelect;
export type NewRoleFeatureAccess = typeof roleFeatureAccess.$inferInsert;
