import { relations, sql } from 'drizzle-orm';
import { pgTable, timestamp, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { roleFeatureAccess } from './role-feature-access.schema';

export const features = pgTable('features', {
  id: varchar('id', { length: 255 }).primaryKey(), // It should be a unique identifier using kebab-case, e.g: "feature-name"
  name: varchar('name', { length: 255 }).notNull(), // It should be a human-readable name, e.g: "Feature Name"
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const featuresRelations = relations(features, ({ many }) => ({
  roleAccess: many(roleFeatureAccess),
}));

export const insertFeatureSchema = createInsertSchema(features);
export const selectFeatureSchema = createSelectSchema(features);

export type Feature = typeof features.$inferSelect;
export type NewFeature = typeof features.$inferInsert;
