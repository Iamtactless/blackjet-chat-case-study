import { pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

// users the table
export const mongodbMembershipMapping = pgTable('mongodb_membership_mapping', {
  id: uuid('id').primaryKey(),
  membershipId: uuid('membership_id'),
  mongodbMembershipId: varchar('mongodb_membership_id', { length: 255 }),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
  modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
});

export const insertMongodbMembershipMappingSchema = createInsertSchema(mongodbMembershipMapping);
export const selectMongodbMembershipMappingSchema = createSelectSchema(mongodbMembershipMapping);

export type MongodbMembershipMapping = typeof mongodbMembershipMapping.$inferSelect;
export type NewMongodbMembershipMapping = typeof mongodbMembershipMapping.$inferInsert;
