import { relations } from 'drizzle-orm';
import { index, pgTable, timestamp, uuid, varchar } from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { userPets } from './user-pet.schema';

export const userPetAssistanceAnimals = pgTable(
  'user_pet_assistance_animal',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    petId: uuid('pet_id')
      .notNull()
      .references(() => userPets.id),
    assistanceAnimalProofUrl: varchar('assistance_animal_proof_url', { length: 255 }),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_pet_assistance_pet_id_idx').on(table.petId)],
);

// Because the previous user pet assistance animal schema named as `userPetAssistanceAnimal`,
// so we need to export the `userPetAssistanceAnimal` to keep the backward compatibility
export const userPetAssistanceAnimal = userPetAssistanceAnimals;

export const userPetAssistanceAnimalsRelations = relations(userPetAssistanceAnimals, ({ one }) => ({
  pet: one(userPets, {
    fields: [userPetAssistanceAnimals.petId],
    references: [userPets.id],
  }),
}));

export const insertUserPetAssistanceAnimalSchema = createInsertSchema(userPetAssistanceAnimals);
export const selectUserPetAssistanceAnimalSchema = createSelectSchema(userPetAssistanceAnimals);

export type UserPetAssistanceAnimal = typeof userPetAssistanceAnimals.$inferSelect;
export type NewUserPetAssistanceAnimal = typeof userPetAssistanceAnimals.$inferInsert;
