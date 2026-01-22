import { relations } from 'drizzle-orm';
import { boolean, index, integer, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { payloadCmsSchema } from './_schema';
import { payloadHomecardSurvey } from './homecard-survey.schema';

export const payloadHomecardSurveyRadioOptions = payloadCmsSchema.table(
  'homecard_survey_radio_options',
  {
    order: integer('_order').notNull(),
    parentId: uuid('_parent_id').notNull(),
    id: varchar('id'),
    label: varchar('label'),
    value: varchar('value'),
    isDefault: boolean('is_default').default(false),
  },
  table => [
    index('homecard_survey_radio_options_order_idx').on(table.order),
    index('homecard_survey_radio_options_parent_id_idx').on(table.parentId),
  ],
);

export const payloadHomecardSurveyRadioOptionsRelations = relations(
  payloadHomecardSurveyRadioOptions,
  ({ one }) => ({
    parent: one(payloadHomecardSurvey, {
      fields: [payloadHomecardSurveyRadioOptions.parentId],
      references: [payloadHomecardSurvey.id],
    }),
  }),
);

export const insertPayloadHomecardSurveyRadioOptionsSchema = createInsertSchema(
  payloadHomecardSurveyRadioOptions,
);
export const selectPayloadHomecardSurveyRadioOptionsSchema = createSelectSchema(
  payloadHomecardSurveyRadioOptions,
);

export type PayloadHomecardSurveyRadioOptions =
  typeof payloadHomecardSurveyRadioOptions.$inferSelect;
export type NewPayloadHomecardSurveyRadioOptions =
  typeof payloadHomecardSurveyRadioOptions.$inferInsert;
