import { relations, sql } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { tempHeldSeats } from './temp-held-seat.schema';

export const heartBeatSessions = pgTable(
  'heart_beat_sessions',
  {
    id: uuid('id').primaryKey(),
    tempHeldSeatId: uuid('temp_held_seat_id').references(() => tempHeldSeats.id, {
      onDelete: 'cascade',
    }),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
  },
  table => [index('heart_beat_sessions_temp_held_seat_id_idx').on(table.tempHeldSeatId)],
);

export const heartBeatSessionsRelations = relations(heartBeatSessions, ({ one }) => ({
  tempHeldSeat: one(tempHeldSeats, {
    fields: [heartBeatSessions.tempHeldSeatId],
    references: [tempHeldSeats.id],
  }),
}));

export const insertHeartBeatSessionSchema = createInsertSchema(heartBeatSessions);
export const selectHeartBeatSessionSchema = createSelectSchema(heartBeatSessions);

export type HeartBeatSession = typeof heartBeatSessions.$inferSelect;
export type NewHeartBeatSession = typeof heartBeatSessions.$inferInsert;
