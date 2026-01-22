import { relations } from 'drizzle-orm';
import { pgTable, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { adminRoles } from './admin-roles.schema';
import { roleFeatureAccess } from './role-feature-access.schema';

export const roles = pgTable('roles', {
  id: varchar('id').primaryKey(), // It should be a unique identifier using kebab-case, e.g: "super-admin"
  name: varchar('name', { length: 255 }).notNull(), // It should be a human-readable name, e.g: "Super Admin"
  description: varchar('description', { length: 255 }),
});

export const rolesRelations = relations(roles, ({ many }) => ({
  admins: many(adminRoles),
  featureAccess: many(roleFeatureAccess),
}));

export const insertRoleSchema = createInsertSchema(roles);
export const selectRoleSchema = createSelectSchema(roles);

export type Role = typeof roles.$inferSelect;
export type NewRole = typeof roles.$inferInsert;
