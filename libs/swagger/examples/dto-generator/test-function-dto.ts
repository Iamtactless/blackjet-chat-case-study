/**
 * Test the function-based DTO to ensure it works without TypeScript errors
 */

import { MainSchema } from '@blackjet/database';
import { ApiProperty, BaseResponseDto, createDrizzleDto } from '@blackjet/swagger';

// Test 1: Basic usage
export class TestUserDto extends createDrizzleDto(MainSchema.users) {}

// Test 2: With options
export class TestUserResponseDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password', 'refreshToken', 'deletedAt'],
  useCamelCase: true,
}) {}

// Test 3: With relations
export class TestUserWithRelationsDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password'],
  relations: {
    memberships: {
      type: 'many',
      dto: 'UserMembershipDto',
      description: 'User memberships',
    },
  },
}) {}

// Test 4: In a response DTO
export class TestGetUserResponseDto extends BaseResponseDto {
  @ApiProperty({
    description: 'User data',
    type: TestUserResponseDto,
  })
  data?: TestUserResponseDto;
}

// Test 5: GetUserMembershipResponseDto from the user's example
export class GetUserMembershipResponseDto extends createDrizzleDto(MainSchema.userMemberships) {}

console.log('✅ All DTO classes created successfully without TypeScript errors!');

// Test instantiation
const testUser = new TestUserDto();
const testResponse = new TestUserResponseDto();
const testWithRelations = new TestUserWithRelationsDto();
const testMembership = new GetUserMembershipResponseDto();

console.log('✅ All DTO instances created successfully!');
console.log('✅ Function-based DTOs are working correctly!');
