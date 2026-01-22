import { index, jsonb, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { s3Files } from './s3-files.schema';

export const documentTypeEnum = pgEnum('document_type', ['PASSPORT', 'DRIVERS_LICENSE', 'ID_CARD']);

export const veriffSessions = pgTable(
  'veriff_session',
  {
    sessionId: uuid('session_id').primaryKey().notNull(),
    userId: uuid('user_id').notNull(),
    documentType: documentTypeEnum('document_type'),
    eventData: jsonb('event_data'),
    frontUrl: varchar('front_url', { length: 255 }),
    backUrl: varchar('back_url', { length: 255 }),
    selfieUrl: varchar('selfie_url', { length: 255 }),
    frontRecordingUrl: varchar('front_recording_url', { length: 255 }),
    backRecordingUrl: varchar('back_recording_url', { length: 255 }),
    selfieRecordingUrl: varchar('selfie_recording_url', { length: 255 }),
    frontRecordingFileId: uuid('front_recording_file_id').references(() => s3Files.id),
    backRecordingFileId: uuid('back_recording_file_id').references(() => s3Files.id),
    selfieRecordingFileId: uuid('selfie_recording_file_id').references(() => s3Files.id),
    frontFileId: uuid('front_file_id').references(() => s3Files.id),
    backFileId: uuid('back_file_id').references(() => s3Files.id),
    selfieFileId: uuid('selfie_file_id').references(() => s3Files.id),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
  },
  table => [index('veriff_session_user_id_idx').on(table.userId)],
);

// Because the previous schema named as `veriffSession`,
// so we need to export the previous name to keep the backward compatibility
export const veriffSession = veriffSessions;

export const insertVeriffSessionSchema = createInsertSchema(veriffSessions);
export const selectVeriffSessionSchema = createSelectSchema(veriffSessions);

export type VeriffSession = typeof veriffSessions.$inferSelect;
export type NewVeriffSession = typeof veriffSessions.$inferInsert;
