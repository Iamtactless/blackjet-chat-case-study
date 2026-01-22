import { relations, sql } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { pilots } from './pilots.schema';
import { s3Files } from './s3-files.schema';

export const pilotProfilePicture = pgTable(
  'pilot_profile_picture',
  {
    id: uuid('id').primaryKey(),
    pilotId: uuid('pilot_id')
      .notNull()
      .references(() => pilots.id),
    profilePicUrl: varchar('profile_pic_url', { length: 255 }), //'profile picture url'
    profilePicId: uuid('profile_pic_id').references(() => s3Files.id),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .default(sql`now()`),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('pilot_profile_picture_pilot_id_index').on(table.pilotId)],
);

export const pilotProfilePictureRelations = relations(pilotProfilePicture, ({ one }) => ({
  pilot: one(pilots, {
    fields: [pilotProfilePicture.pilotId],
    references: [pilots.id],
  }),
}));

export const insertPilotProfilePictureSchema = createInsertSchema(pilotProfilePicture);
export const selectPilotProfilePictureSchema = createSelectSchema(pilotProfilePicture);

export type PilotProfilePicture = typeof pilotProfilePicture.$inferSelect;
export type NewPilotProfilePicture = typeof pilotProfilePicture.$inferInsert;
