#!/usr/bin/env tsx

/**
 * Test Swagger metadata generation for function-based DTOs
 */

import { MainSchema } from '@blackjet/database';
import { createDrizzleDto } from '@blackjet/swagger';
import 'reflect-metadata';

// Create a test DTO
export class TestUserMembershipDto extends createDrizzleDto(MainSchema.userMemberships, {
  excludeFields: ['created_at', 'modified_at', 'deleted_at'],
  useCamelCase: true,
}) {}

// Check if Swagger metadata is properly registered
console.log('Testing Swagger metadata for TestUserMembershipDto...\n');

// Get all metadata keys
const metadataKeys = Reflect.getMetadataKeys(TestUserMembershipDto.prototype);
console.log('Metadata keys:', metadataKeys);

// Check for Swagger API model properties
const apiModelProperties = Reflect.getMetadata(
  'swagger/apiModelProperties',
  TestUserMembershipDto.prototype,
);

console.log('\nSwagger API Model Properties:', apiModelProperties);

// List all properties
console.log('\nDefined properties:');
Object.getOwnPropertyNames(TestUserMembershipDto.prototype).forEach(prop => {
  if (prop !== 'constructor') {
    const descriptor = Object.getOwnPropertyDescriptor(TestUserMembershipDto.prototype, prop);
    console.log(`  - ${prop}:`, descriptor);
  }
});

// Create an instance and check properties
const instance = new TestUserMembershipDto();
console.log('\nInstance properties:', Object.keys(instance));

// Test with a simpler schema
console.log('\n\nTesting with a simple DTO...');

export class SimpleUserDto extends createDrizzleDto(MainSchema.users, {
  excludeFields: ['password', 'refresh_token', 'created_at', 'modified_at', 'deleted_at'],
  useCamelCase: true,
}) {}

const simpleMetadata = Reflect.getMetadata('swagger/apiModelProperties', SimpleUserDto.prototype);

console.log('Simple DTO Swagger metadata:', simpleMetadata);

// Create instance
const simpleInstance = new SimpleUserDto();
console.log('Simple DTO instance keys:', Object.keys(simpleInstance));
