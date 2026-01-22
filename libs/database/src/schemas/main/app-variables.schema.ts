import { sql } from 'drizzle-orm';
import { boolean, pgEnum, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

export const appVariableDataTypeEnum = pgEnum('app_variable_data_type', [
  'Float',
  'Integer',
  'Boolean',
  'String',
  'Date',
  'Time',
  'DateTime',
]);

export enum AppVariableDataType {
  Float = 'Float',
  Integer = 'Integer',
  Boolean = 'Boolean',
  String = 'String',
  Date = 'Date',
  Time = 'Time',
  DateTime = 'DateTime',
}

export const appVariables = pgTable('app_variables', {
  id: uuid('id').primaryKey().defaultRandom(),
  name: varchar('name', { length: 255 }).notNull().unique(),
  category: varchar('category', { length: 255 }).notNull().default('GENERAL'),
  dataType: appVariableDataTypeEnum('data_type').notNull().default('String'),
  value: varchar('value', { length: 255 }).notNull(),
  activeStatus: boolean('active_status').notNull().default(true),
  unlisted: boolean('unlisted').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
  modifiedAt: timestamp('modified_at', { withTimezone: true })
    .notNull()
    .default(sql`now()`),
});

export const insertAppVariableSchema = createInsertSchema(appVariables);
export const selectAppVariableSchema = createSelectSchema(appVariables);

export type AppVariable = typeof appVariables.$inferSelect;
export type NewAppVariable = typeof appVariables.$inferInsert;
