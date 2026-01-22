#!/usr/bin/env tsx

/**
 * Example: Generate DTOs from Zod Schemas
 * Run: npx tsx generate-from-zod.example.ts
 */

import {
  DtoFieldHelpers,
  extractFieldsFromZodSchema,
  generateDtoClassCode,
  generateDtoFromZodSchema,
  type DtoClassConfig,
} from '@blackjet/swagger';
import { z } from 'zod';

// Example 1: Simple Zod schema to DTO
const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phoneNumber: z
    .string()
    .regex(/^\+?[1-9]\d{1,14}$/)
    .optional(),
  isActive: z.boolean().default(true),
});

const createUserDtoConfig = generateDtoFromZodSchema(
  createUserSchema,
  'CreateUserDto',
  {
    description: 'DTO for creating a new user',
    excludeFields: ['password'], // Don't include password in response DTOs
    useCamelCase: true,
  },
);

const createUserDtoCode = generateDtoClassCode(createUserDtoConfig);
console.log('📄 Generated CreateUserDto from Zod schema:\n');
console.log(createUserDtoCode);

// Example 2: Complex Zod schema with enums and nested objects
const bookingStatus = z.enum([
  'pending',
  'confirmed',
  'cancelled',
  'completed',
]);
const paymentMethod = z.enum([
  'credit_card',
  'debit_card',
  'paypal',
  'bank_transfer',
]);

const createBookingSchema = z.object({
  flightId: z.string().uuid(),
  userId: z.string().uuid(),
  status: bookingStatus,
  seatNumbers: z.array(z.string()),
  totalAmount: z.number().positive(),
  currency: z.string().length(3).default('USD'),
  paymentMethod: paymentMethod,
  passengerDetails: z.object({
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().email(),
    phone: z.string(),
    dateOfBirth: z.string().datetime(),
  }),
  specialRequests: z.string().optional(),
  bookingDate: z.date(),
});

// Extract fields and customize
const bookingFields = extractFieldsFromZodSchema(createBookingSchema, {
  useCamelCase: true,
});

// Add custom fields or modify existing ones
const enhancedBookingFields = bookingFields.map((field) => {
  if (field.name === 'totalAmount') {
    return {
      ...field,
      type: String, // Use string for decimal precision
      description: 'Total booking amount',
      example: '999.99',
    };
  }
  if (field.name === 'status') {
    return {
      ...field,
      description: 'Booking status',
      apiPropertyOptions: {
        enum: ['pending', 'confirmed', 'cancelled', 'completed'],
        example: 'pending',
      },
    };
  }
  return field;
});

const bookingDtoConfig: DtoClassConfig = {
  className: 'CreateBookingDto',
  description: 'DTO for creating a new booking',
  fields: enhancedBookingFields,
};

const bookingDtoCode = generateDtoClassCode(bookingDtoConfig);
console.log('\n📄 Generated CreateBookingDto from complex Zod schema:\n');
console.log(bookingDtoCode);

// Example 3: Combining Zod fields with custom fields
const updateUserSchema = z.object({
  firstName: z.string().optional(),
  lastName: z.string().optional(),
  phoneNumber: z.string().optional(),
  dateOfBirth: z.string().datetime().optional(),
});

const updateUserFields = extractFieldsFromZodSchema(updateUserSchema);

// Add custom fields not in Zod schema
updateUserFields.push(
  DtoFieldHelpers.timestamp('lastModified', 'Last modification timestamp'),
  DtoFieldHelpers.string('modifiedBy', 'ID of user who made the modification'),
);

const updateUserDtoConfig: DtoClassConfig = {
  className: 'UpdateUserDto',
  description: 'DTO for updating user information',
  fields: updateUserFields,
};

const updateUserDtoCode = generateDtoClassCode(updateUserDtoConfig);
console.log('\n📄 Generated UpdateUserDto combining Zod and custom fields:\n');
console.log(updateUserDtoCode);

// Example 4: Generate validation decorators (future enhancement idea)
console.log('\n💡 Future Enhancement: Generate with validation decorators');
console.log(`
// Future: Generate DTOs with class-validator decorators
export class CreateUserDto {
  @ApiProperty({ example: 'user@example.com' })
  @IsEmail()
  @IsNotEmpty()
  email!: string;

  @ApiProperty({ minLength: 8 })
  @IsString()
  @MinLength(8)
  @IsNotEmpty()
  password!: string;
  
  // ... etc
}
`);