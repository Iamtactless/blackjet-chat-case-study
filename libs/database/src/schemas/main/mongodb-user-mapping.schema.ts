import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const mongodbUserMapping = pgTable('mongodb_user_mapping', {
  id: uuid('id').primaryKey().defaultRandom(),
  userId: uuid('user_id'),
  mongodbUserId: varchar('mongodb_user_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const insertMongodbUserMappingSchema = createInsertSchema(mongodbUserMapping);
export const selectMongodbUserMappingSchema = createSelectSchema(mongodbUserMapping);

export type MongodbUserMapping = typeof mongodbUserMapping.$inferSelect;
export type NewMongodbUserMapping = typeof mongodbUserMapping.$inferInsert;
