import { relations, sql } from 'drizzle-orm';
import { index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadPreferences } from './payload-preferences.schema';
import { payloadUsers } from './users.schema';

export const payloadPreferencesRels = payloadCmsSchema.table(
  'payload_preferences_rels',
  {
    id: integer('id').default(
      sql`nextval('payload_cms.payload_preferences_rels_id_seq'::regclass)`,
    ),
    order: integer('order'),
    parentId: uuid('parent_id').notNull(),
    path: varchar('path').notNull(),
    usersId: uuid('users_id'),
  },
  table => [
    index('payload_preferences_rels_order_idx').on(table.order),
    index('payload_preferences_rels_parent_idx').on(table.parentId),
    index('payload_preferences_rels_path_idx').on(table.path),
    index('payload_preferences_rels_users_id_idx').on(table.usersId),
  ],
);

export const payloadPreferencesRelsRelations = relations(
  payloadPreferencesRels,
  ({ one, many }) => ({
    parent: one(payloadPreferences, {
      fields: [payloadPreferencesRels.parentId],
      references: [payloadPreferences.id],
    }),
    users: one(payloadUsers, {
      fields: [payloadPreferencesRels.usersId],
      references: [payloadUsers.id],
    }),
  }),
);

export const insertPayloadPreferencesRelsSchema = createInsertSchema(payloadPreferencesRels);
export const selectPayloadPreferencesRelsSchema = createSelectSchema(payloadPreferencesRels);

export type PayloadPreferencesRels = typeof payloadPreferencesRels.$inferSelect;
export type NewPayloadPreferencesRels = typeof payloadPreferencesRels.$inferInsert;
