import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardSurvey } from './homecard-survey.schema';

export const payloadHomecardSurveySingleSelectOptions = payloadCmsSchema.table(
  'homecard_survey_single_select_options',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    label: varchar('label'),
    value: varchar('value'),
    isDefault: boolean('is_default').default(false),
  },
  table => [
    index('homecard_survey_single_select_options_order_idx').on(table.order),
    index('homecard_survey_single_select_options_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomecardSurveySingleSelectOptionsRelations = relations(
  payloadHomecardSurveySingleSelectOptions,
  ({ one, many }) => ({
    parent: one(payloadHomecardSurvey, {
      fields: [payloadHomecardSurveySingleSelectOptions.parentId],
      references: [payloadHomecardSurvey.id],
    }),
  }),
);

export const insertPayloadHomecardSurveySingleSelectOptionsSchema = createInsertSchema(
  payloadHomecardSurveySingleSelectOptions,
);
export const selectPayloadHomecardSurveySingleSelectOptionsSchema = createSelectSchema(
  payloadHomecardSurveySingleSelectOptions,
);

export type PayloadHomecardSurveySingleSelectOptions =
  typeof payloadHomecardSurveySingleSelectOptions.$inferSelect;
export type NewPayloadHomecardSurveySingleSelectOptions =
  typeof payloadHomecardSurveySingleSelectOptions.$inferInsert;
