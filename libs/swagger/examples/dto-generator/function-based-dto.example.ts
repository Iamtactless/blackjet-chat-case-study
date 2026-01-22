/**
 * Function-based DTO Generation Example
 * 
 * This shows how to use function-based DTO generation similar to nestjs-zod,
 * but for Drizzle schemas. No CLI needed!
 */

import { MainSchema } from '@blackjet/database';
import { 
  createDrizzleDto, 
  createPartialDrizzleDto,
  createPickDrizzleDto,
  createOmitDrizzleDto,
  DtoFieldHelpers,
  RelationFieldHelpers,
} from '@blackjet/swagger';

// ========================================
// Example 1: Basic DTO from Drizzle Table
// ========================================
console.log('=== Example 1: Basic User DTO ===\n');

// Just like createZodDto, but for Drizzle!
export class UserDto extends createDrizzleDto(MainSchema.users) {}

// With basic options
export class UserResponseDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password', 'refreshToken', 'deletedAt'],
  useCamelCase: true,
}) {}

console.log('✅ Created UserDto and UserResponseDto');

// ========================================
// Example 2: DTO with Relations
// ========================================
console.log('\n=== Example 2: User with Relations ===\n');

export class UserProfileDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password', 'refreshToken'],
  relations: {
    memberships: { 
      type: 'many', 
      dto: 'UserMembershipDto',
      description: 'User memberships' 
    },
    profilePicture: { 
      type: 'one', 
      dto: 'ProfilePictureDto' 
    },
    preferences: { 
      type: 'one', 
      dto: 'UserPreferencesDto' 
    },
  },
  // Add computed fields
  additionalFields: [
    {
      name: 'fullName',
      type: String,
      description: 'User full name',
      example: 'John Doe',
    },
    {
      name: 'hasActiveMembership',
      type: Boolean,
      description: 'Whether user has active membership',
      example: true,
    }
  ],
}) {}

console.log('✅ Created UserProfileDto with relations');

// ========================================
// Example 3: Update DTO (Partial)
// ========================================
console.log('\n=== Example 3: Update DTOs ===\n');

// All fields become optional
export class UpdateUserDto extends createPartialDrizzleDto(MainSchema.users, {
  excludeFields: ['id', 'email', 'password', 'createdAt', 'modifiedAt'],
}) {}

console.log('✅ Created UpdateUserDto (all fields optional)');

// ========================================
// Example 4: Pick specific fields
// ========================================
console.log('\n=== Example 4: Pick Fields ===\n');

// Only include specific fields
export class UserBasicInfoDto extends createPickDrizzleDto(
  MainSchema.users,
  ['id', 'email', 'firstName', 'lastName', 'avatar'],
  {
    additionalFields: [
      {
        name: 'displayName',
        type: String,
        description: 'User display name',
        example: 'John D.',
      }
    ]
  }
) {}

console.log('✅ Created UserBasicInfoDto with picked fields');

// ========================================
// Example 5: Omit specific fields
// ========================================
console.log('\n=== Example 5: Omit Fields ===\n');

// Exclude sensitive fields
export class UserPublicDto extends createOmitDrizzleDto(
  MainSchema.users,
  ['password', 'refreshToken', 'twoFactorSecret', 'emailVerificationToken'],
) {}

console.log('✅ Created UserPublicDto without sensitive fields');

// ========================================
// Example 6: Advanced Customization
// ========================================
console.log('\n=== Example 6: Advanced Customization ===\n');

export class UserMembershipDetailDto extends createDrizzleDto(MainSchema.userMemberships, {
  // Custom field transformations
  fieldTransformers: {
    price: (field) => ({
      ...field,
      description: 'Membership price in AUD',
      example: '99.99',
      apiPropertyOptions: {
        minimum: 0,
        maximum: 9999.99,
      }
    }),
    nextRenewalDate: (field) => ({
      ...field,
      description: 'Next renewal date (ISO 8601)',
      example: new Date().toISOString(),
    }),
  },
  // Make some fields optional
  optionalFields: ['endedAt', 'cancelledAt'],
  // Custom examples
  fieldExamples: {
    membershipId: '550e8400-e29b-41d4-a716-446655440000',
    status: 'active',
  },
  // Add relations
  relations: {
    user: { type: 'one', dto: UserBasicInfoDto },
    membership: { type: 'one', dto: 'MembershipPlanDto' },
    transactions: { type: 'many', dto: 'TransactionDto' },
  },
  // Additional computed fields
  additionalFields: [
    {
      name: 'isActive',
      type: Boolean,
      description: 'Whether membership is currently active',
      example: true,
    },
    {
      name: 'daysUntilRenewal',
      type: Number,
      description: 'Days until next renewal',
      nullable: true,
      example: 25,
    },
  ],
}) {}

console.log('✅ Created UserMembershipDetailDto with advanced customization');

// ========================================
// Example 7: Using in NestJS Controller
// ========================================
console.log('\n=== Example 7: Usage in Controller ===\n');

const controllerExample = `
import { Controller, Get, Post, Body, Patch } from '@nestjs/common';
import { ApiTags, ApiOperation } from '@nestjs/swagger';

@ApiTags('Users')
@Controller('users')
export class UserController {
  @Get('profile')
  @ApiOperation({ summary: 'Get user profile' })
  async getProfile(): Promise<UserProfileDto> {
    // UserProfileDto is fully typed with all relations
    return {
      id: '123',
      email: 'user@example.com',
      firstName: 'John',
      lastName: 'Doe',
      fullName: 'John Doe',
      hasActiveMembership: true,
      memberships: [],
      profilePicture: null,
      preferences: null,
    };
  }

  @Patch('profile')
  @ApiOperation({ summary: 'Update user profile' })
  async updateProfile(@Body() dto: UpdateUserDto): Promise<UserResponseDto> {
    // All fields in UpdateUserDto are optional
    // Swagger will show this correctly
    return this.userService.update(dto);
  }
}
`;

console.log('Controller Example:');
console.log(controllerExample);

// ========================================
// Example 8: Combining with Zod
// ========================================
console.log('\n=== Example 8: Combining with Zod ===\n');

import { z } from 'zod';
import { createZodDto } from 'nestjs-zod';

// Create input validation with Zod
const createUserSchema = z.object({
  email: z.string().email(),
  password: z.string().min(8),
  firstName: z.string(),
  lastName: z.string(),
});

// Input DTO from Zod (with validation)
export class CreateUserDto extends createZodDto(createUserSchema) {}

// Response DTO from Drizzle (matches DB structure)
export class CreateUserResponseDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password', 'refreshToken'],
  additionalFields: [
    {
      name: 'isNewUser',
      type: Boolean,
      description: 'Whether this is a newly created user',
      example: true,
    }
  ]
}) {}

console.log('✅ Combined Zod (input) and Drizzle (output) DTOs');

// ========================================
// Summary
// ========================================
console.log('\n=== Summary ===\n');
console.log(`
✨ Function-based DTO generation provides:

1. No CLI needed - DTOs are generated at runtime
2. Full TypeScript support and type safety
3. Works like nestjs-zod but for Drizzle schemas
4. Swagger documentation is automatically generated
5. Highly customizable with options
6. Can be combined with Zod for input validation

Best Practices:
- Use Zod DTOs for input (POST/PUT/PATCH) - validation
- Use Drizzle DTOs for output (responses) - matches DB
- Use Pick/Omit variants for specific use cases
- Add computed fields for business logic
- Keep sensitive fields excluded by default
`);

// Type checking examples
console.log('\n=== Type Safety Examples ===\n');

// These would give TypeScript errors:
// const user: UserResponseDto = { password: '123' }; // Error: password is excluded
// const update: UpdateUserDto = { email: 123 }; // Error: email must be string
// const basic: UserBasicInfoDto = { password: '123' }; // Error: password not in picked fields

// These work correctly:
const validUser: UserResponseDto = {
  id: '123',
  email: 'test@example.com',
  firstName: 'John',
  lastName: 'Doe',
  // ... other fields
} as UserResponseDto;

const validUpdate: UpdateUserDto = {
  firstName: 'Jane', // Optional, can be omitted
  // Can update only what's needed
} as UpdateUserDto;

console.log('✅ Full type safety maintained!');