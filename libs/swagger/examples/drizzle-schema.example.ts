import {
  extractFieldsFromDrizzleTable,
  generateDtoClassCode,
  generateDtoFromDrizzleTable,
} from '../src/dto-generator';

/**
 * Example: Converting Drizzle Table Schema to DTO
 *
 * This example shows how to generate DTOs from Drizzle table schemas
 * to avoid TypeScript type inference issues.
 */

// Example 1: Mock Drizzle table schema structure
// In real usage, this would be imported from @blackjet/database
const mockUserTable = {
  _: {
    columns: {
      id: {
        config: {
          dataType: 'uuid',
          primaryKey: true,
          notNull: true,
          hasDefault: true,
        },
      },
      email: {
        config: {
          dataType: 'varchar',
          unique: true,
          notNull: true,
        },
      },
      first_name: {
        config: {
          dataType: 'varchar',
          notNull: false,
        },
      },
      last_name: {
        config: {
          dataType: 'varchar',
          notNull: false,
        },
      },
      is_active: {
        config: {
          dataType: 'boolean',
          notNull: true,
          hasDefault: true,
          default: true,
        },
      },
      created_at: {
        config: {
          dataType: 'timestamp',
          notNull: true,
          hasDefault: true,
        },
      },
      modified_at: {
        config: {
          dataType: 'timestamp',
          notNull: true,
          hasDefault: true,
        },
      },
      deleted_at: {
        config: {
          dataType: 'timestamp',
          notNull: false,
        },
      },
    },
  },
};

// Example 2: Extract fields from the table
console.log('=== Extracting fields from Drizzle table ===');
const fields = extractFieldsFromDrizzleTable(mockUserTable);
console.log('Extracted fields:', fields);

// Example 3: Generate DTO configuration
console.log('\n=== Generating DTO configuration ===');
const userDtoConfig = generateDtoFromDrizzleTable(mockUserTable, 'UserDto', {
  description: 'User data transfer object',
  excludeFields: ['createdAt', 'modifiedAt', 'deletedAt'], // Exclude timestamps
  useCamelCase: true, // Convert snake_case to camelCase
});
console.log('DTO Config:', userDtoConfig);

// Example 4: Generate TypeScript code
console.log('\n=== Generated TypeScript Code ===');
const generatedCode = generateDtoClassCode(userDtoConfig);
console.log(generatedCode);

// Example 5: Real-world usage with actual Drizzle table
// This is how you would use it in practice:
/*
import { MainSchema } from '@blackjet/database';

// Generate DTO from users table
const userResponseDtoConfig = generateDtoFromDrizzleTable(
  MainSchema.users,
  'UserResponseDto',
  {
    description: 'User response DTO',
    excludeFields: ['password', 'createdAt', 'modifiedAt', 'deletedAt'],
  }
);

// Generate the code or use the class
const UserResponseDto = generateDtoClass(userResponseDtoConfig);
// or
const dtoCode = generateDtoClassCode(userResponseDtoConfig);
*/

// Example 6: Handling relations (future enhancement)
const mockUserMembershipTable = {
  _: {
    columns: {
      id: { config: { dataType: 'uuid', primaryKey: true, notNull: true } },
      user_id: { config: { dataType: 'uuid', notNull: true, references: 'users.id' } },
      membership_id: { config: { dataType: 'uuid', notNull: true, references: 'memberships.id' } },
      price: { config: { dataType: 'decimal', notNull: true } },
      next_renewal_date: { config: { dataType: 'timestamp', notNull: true } },
      purchased_at: { config: { dataType: 'timestamp', notNull: true } },
    },
  },
};

console.log('\n=== User Membership DTO ===');
const userMembershipDtoConfig = generateDtoFromDrizzleTable(
  mockUserMembershipTable,
  'UserMembershipDto',
  {
    description: 'User membership information',
    excludeFields: [],
    useCamelCase: true,
  },
);

const userMembershipCode = generateDtoClassCode(userMembershipDtoConfig);
console.log(userMembershipCode);

// Example 7: Custom field handling
console.log('\n=== Custom Field Handling ===');
const customDtoConfig = generateDtoFromDrizzleTable(mockUserTable, 'CustomUserDto', {
  description: 'Custom user DTO with specific fields',
  excludeFields: ['createdAt', 'modifiedAt', 'deletedAt', 'is_active'],
  useCamelCase: true,
});

// You can also modify the fields after extraction
customDtoConfig.fields = customDtoConfig.fields.map(field => {
  // Add custom validation messages
  if (field.name === 'email') {
    field.apiPropertyOptions = {
      ...field.apiPropertyOptions,
      example: 'user@example.com',
      format: 'email',
    };
  }
  return field;
});

const customCode = generateDtoClassCode(customDtoConfig);
console.log(customCode);
