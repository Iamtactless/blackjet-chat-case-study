import { relations, sql } from 'drizzle-orm';
import { index, jsonb, pgEnum, pgTable, timestamp, uniqueIndex, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { homecards } from './homecards.schema';
import { users } from './user.schema';

export const homecardAssignmentStatusEnum = pgEnum('homecard_assignment_status', [
  'ACTIVE',
  'DISMISSED',
  'SNOOZED',
]);

export const userHomecardAssignments = pgTable(
  'user_homecard_assignments',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id),
    homecardId: uuid('homecard_id')
      .notNull()
      .references(() => homecards.id),
    status: homecardAssignmentStatusEnum('status').notNull().default('ACTIVE'),
    params: jsonb('params').$type<Record<string, unknown>>(),
    // Activity timestamps
    viewedAt: timestamp('viewed_at', { withTimezone: true }),
    closedAt: timestamp('closed_at', { withTimezone: true }), // Renamed from dismissedAt for consistency
    snoozedUntil: timestamp('snoozed_until', { withTimezone: true }),
    safetyVideoWatchedAt: timestamp('safety_video_watched_at', { withTimezone: true }),
    // System timestamps
    assignedAt: timestamp('assigned_at', { withTimezone: true }).notNull().defaultNow(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [
    uniqueIndex('user_homecard_assignments_user_homecard_idx').on(table.userId, table.homecardId),
    index('user_homecard_assignments_user_id_idx').on(table.userId),
    index('user_homecard_assignments_homecard_id_idx').on(table.homecardId),
    index('user_homecard_assignments_status_idx').on(table.status),
    index('user_homecard_assignments_snoozed_until_idx')
      .on(table.snoozedUntil)
      .where(sql`${table.snoozedUntil} IS NOT NULL`),
  ],
);

export const userHomecardAssignmentsRelations = relations(userHomecardAssignments, ({ one }) => ({
  user: one(users, {
    fields: [userHomecardAssignments.userId],
    references: [users.id],
  }),
  homecard: one(homecards, {
    fields: [userHomecardAssignments.homecardId],
    references: [homecards.id],
  }),
}));

export const insertUserHomecardAssignmentSchema = createInsertSchema(userHomecardAssignments);
export const selectUserHomecardAssignmentSchema = createSelectSchema(userHomecardAssignments);

export type UserHomecardAssignment = typeof userHomecardAssignments.$inferSelect;
export type NewUserHomecardAssignment = typeof userHomecardAssignments.$inferInsert;
