import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { createInsertSchema, createSelectSchema } from 'drizzle-zod';

import { petBookingUnits } from './pet-booking-units.schema';
import { s3Files } from './s3-files.schema';
import { userPetAssistanceAnimals } from './user-pet-assistance.schema';
import { users } from './user.schema';

export const animalTypeEnum = pgEnum('animal_type', ['DOG', 'CAT']);
export const genderEnum = pgEnum('gender', ['MALE', 'FEMALE']);

export const userPets = pgTable(
  'user_pets',
  {
    id: uuid('id').primaryKey().defaultRandom(),
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id),
    pictureUrl: varchar('picture_url', { length: 255 }),
    pictureId: uuid('picture_id').references(() => s3Files.id),
    animalType: animalTypeEnum('animal_type'),
    name: varchar('name', { length: 255 }),
    breed: varchar('breed', { length: 255 }),
    weight: integer('weight').default(0),
    petSize: varchar('pet_size', { length: 255 }),
    gender: genderEnum('gender'),
    age: integer('age').default(0),
    bio: text('bio'),
    petLiabilitySignedPdfUrl: varchar('pet_liability_signed_pdf_url', { length: 255 }),
    assistanceAnimal: boolean('assistance_animal').default(false),
    createdAt: timestamp('created_at', { withTimezone: true }).defaultNow(),
    modifiedAt: timestamp('modified_at', { withTimezone: true }).defaultNow(),
    deletedAt: timestamp('deleted_at', { withTimezone: true }),
  },
  table => [index('user_pets_owner_id_idx').on(table.ownerId)],
);

export const userPetsRelations = relations(userPets, ({ one, many }) => ({
  owner: one(users, {
    fields: [userPets.ownerId],
    references: [users.id],
  }),
  petAssistanceAnimals: many(userPetAssistanceAnimals),
  petBookingUnits: many(petBookingUnits),
}));

export const insertUserPetSchema = createInsertSchema(userPets);
export const selectUserPetSchema = createSelectSchema(userPets);

export type UserPet = typeof userPets.$inferSelect;
export type NewUserPet = typeof userPets.$inferInsert;
