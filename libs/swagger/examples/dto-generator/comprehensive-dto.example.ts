#!/usr/bin/env tsx

/**
 * Comprehensive Example: All DTO Generation Features
 * Shows: Drizzle tables, Zod schemas, relations, and custom fields
 */

import { MainSchema } from '@blackjet/database';
import {
  DtoFieldHelpers,
  extractFieldsFromDrizzleTableWithRelations,
  extractFieldsFromZodSchema,
  generateDtoClassCode,
  generateDtoFromZodSchema,
  RelationFieldHelpers,
  type DtoClassConfig,
  type DtoFieldConfig,
} from '@blackjet/swagger';
import { z } from 'zod';

console.log('🚀 Comprehensive DTO Generation Examples\n');

// ==========================================
// Example 1: Complex DTO with Everything
// ==========================================
console.log('=== Example 1: User Profile DTO with All Features ===\n');

// Start with Drizzle base fields
const userFields = extractFieldsFromDrizzleTableWithRelations(MainSchema.users, {
  excludeFields: ['password', 'created_at', 'modified_at', 'deleted_at'],
  useCamelCase: true,
});

// Add Zod validation schema fields
const userPreferencesSchema = z.object({
  theme: z.enum(['light', 'dark', 'auto']).default('auto'),
  language: z.string().default('en'),
  notifications: z.object({
    email: z.boolean().default(true),
    push: z.boolean().default(false),
    sms: z.boolean().default(false),
  }),
});

const preferenceFields = extractFieldsFromZodSchema(userPreferencesSchema, {
  useCamelCase: true,
});

// Combine all fields
const userProfileFields: DtoFieldConfig[] = [
  ...userFields,

  // Add relations
  RelationFieldHelpers.oneToOne('profilePicture', 'UserProfilePictureDto', 'User profile picture'),
  RelationFieldHelpers.oneToMany('memberships', 'UserMembershipDto', 'User memberships'),
  RelationFieldHelpers.oneToMany('bookings', 'BookingDto', 'User flight bookings'),

  // Add preferences as nested object
  {
    name: 'preferences',
    type: Object,
    description: 'User preferences',
    nullable: false,
    apiPropertyOptions: {
      properties: {
        theme: { type: 'string', enum: ['light', 'dark', 'auto'] },
        language: { type: 'string' },
        notifications: {
          type: 'object',
          properties: {
            email: { type: 'boolean' },
            push: { type: 'boolean' },
            sms: { type: 'boolean' },
          },
        },
      },
    },
  },

  // Add computed fields
  {
    name: 'hasActiveMembership',
    type: Boolean,
    description: 'Whether user has an active membership',
    example: true,
  },
  {
    name: 'membershipTier',
    type: String,
    description: 'Current membership tier',
    nullable: true,
    apiPropertyOptions: {
      enum: ['bronze', 'silver', 'gold', 'platinum'],
      example: 'gold',
    },
  },
];

const userProfileDtoConfig: DtoClassConfig = {
  className: 'UserProfileDto',
  description: 'Complete user profile with all related data',
  fields: userProfileFields,
};

const userProfileCode = generateDtoClassCode(userProfileDtoConfig);
console.log(userProfileCode);

// ==========================================
// Example 2: Create/Update DTOs from Zod
// ==========================================
console.log('\n\n=== Example 2: Create/Update DTOs from Zod Schemas ===\n');

// Create user schema
const createUserSchema = z.object({
  email: z.string().email('Invalid email format'),
  password: z
    .string()
    .min(8, 'Password must be at least 8 characters')
    .regex(/[A-Z]/, 'Password must contain uppercase')
    .regex(/[0-9]/, 'Password must contain number'),
  firstName: z.string().min(1).max(50),
  lastName: z.string().min(1).max(50),
  phoneNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/)
    .optional(),
  dateOfBirth: z.string().datetime().optional(),
  referralCode: z.string().optional(),
});

const createUserDto = generateDtoFromZodSchema(createUserSchema, 'CreateUserDto', {
  description: 'DTO for user registration',
  excludeFields: [], // Include all fields for creation
});

// Update user schema (partial)
const updateUserSchema = createUserSchema.omit({ email: true, password: true }).partial();

const updateUserDto = generateDtoFromZodSchema(updateUserSchema, 'UpdateUserDto', {
  description: 'DTO for updating user profile',
});

console.log('Create User DTO:');
console.log(generateDtoClassCode(createUserDto));
console.log('\nUpdate User DTO:');
console.log(generateDtoClassCode(updateUserDto));

// ==========================================
// Example 3: Response DTO with Pagination
// ==========================================
console.log('\n\n=== Example 3: Paginated Response DTO ===\n');

const paginatedResponseConfig: DtoClassConfig = {
  className: 'PaginatedUsersResponseDto',
  description: 'Paginated list of users',
  fields: [
    RelationFieldHelpers.oneToMany('items', 'UserDto', 'List of users'),
    DtoFieldHelpers.number('total', 'Total number of items'),
    DtoFieldHelpers.number('page', 'Current page number', 1),
    DtoFieldHelpers.number('limit', 'Items per page', 10),
    DtoFieldHelpers.number('totalPages', 'Total number of pages'),
    {
      name: 'hasNext',
      type: Boolean,
      description: 'Whether there is a next page',
      example: true,
    },
    {
      name: 'hasPrevious',
      type: Boolean,
      description: 'Whether there is a previous page',
      example: false,
    },
  ],
};

console.log(generateDtoClassCode(paginatedResponseConfig));

// ==========================================
// Example 4: Nested DTOs with Relations
// ==========================================
console.log('\n\n=== Example 4: Booking DTO with Nested Relations ===\n');

const bookingWithDetailsConfig: DtoClassConfig = {
  className: 'BookingDetailsDto',
  description: 'Booking with all related information',
  fields: [
    DtoFieldHelpers.id('id', 'Booking ID'),
    DtoFieldHelpers.string('bookingReference', 'Booking reference code', 'BJ-2024-001'),
    DtoFieldHelpers.string('status', 'Booking status'),

    // User relation
    RelationFieldHelpers.oneToOne('user', 'UserDto', 'User who made the booking'),

    // Flight relation with nested details
    {
      name: 'flight',
      type: Object,
      description: 'Flight details',
      apiPropertyOptions: {
        type: 'FlightDto',
        properties: {
          id: { type: 'string' },
          flightNumber: { type: 'string' },
          departure: {
            type: 'object',
            properties: {
              airport: { $ref: '#/components/schemas/AirportDto' },
              time: { type: 'string', format: 'date-time' },
            },
          },
          arrival: {
            type: 'object',
            properties: {
              airport: { $ref: '#/components/schemas/AirportDto' },
              time: { type: 'string', format: 'date-time' },
            },
          },
        },
      },
    },

    // Passengers
    RelationFieldHelpers.oneToMany('passengers', 'PassengerDto', 'Booking passengers'),

    // Payment information
    {
      name: 'payment',
      type: Object,
      description: 'Payment information',
      apiPropertyOptions: {
        properties: {
          method: { type: 'string', enum: ['credit_card', 'debit_card', 'paypal'] },
          amount: { type: 'string', example: '999.99' },
          currency: { type: 'string', example: 'USD' },
          status: { type: 'string', enum: ['pending', 'completed', 'failed'] },
        },
      },
    },
  ],
};

console.log(generateDtoClassCode(bookingWithDetailsConfig));

// ==========================================
// Summary
// ==========================================
console.log('\n\n=== Summary ===');
console.log(`
✅ Generated DTOs demonstrate:
   - Base fields from Drizzle tables
   - Fields from Zod schemas with validation
   - One-to-one and one-to-many relations
   - Nested objects with custom properties
   - Computed/virtual fields
   - Enums and complex types
   - Pagination patterns
   - Response DTOs with metadata

🎯 Best Practices:
   1. Use Drizzle for database fields
   2. Use Zod for input validation
   3. Add relations for associated data
   4. Include computed fields for business logic
   5. Keep DTOs focused and purposeful
`);
