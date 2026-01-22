import {
  boolean,
  index,
  integer,
  pgTable,
  time,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const supportAvailability = pgTable(
  'support_availability',
  {
    id: uuid('id').primaryKey(),
    dayOfWeek: integer('day_of_week').notNull(),
    startTime: time('start_time').notNull(),
    endTime: time('end_time').notNull(),
    timezone: varchar('timezone').notNull().default('Australia/Sydney'),
    isActive: boolean('is_active').default(true),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [
    index('idx_support_availability_day_of_week').on(table.dayOfWeek),
    index('idx_support_availability_is_active').on(table.isActive),
  ],
);

export const insertSupportAvailabilitySchema = createInsertSchema(supportAvailability);
export const selectSupportAvailabilitySchema = createSelectSchema(supportAvailability);

export type SupportAvailability = typeof supportAvailability.$inferSelect;
export type NewSupportAvailability = typeof supportAvailability.$inferInsert;
