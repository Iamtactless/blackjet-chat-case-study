#!/usr/bin/env tsx

/**
 * Example: Generate DTOs with Relations
 * Run: npx tsx generate-with-relations.example.ts
 */

import { MainSchema } from '@blackjet/database';
import {
  generateDtoClassCode,
  generateDtoFromDrizzleTable,
  extractFieldsFromDrizzleTableWithRelations,
  RelationFieldHelpers,
  type DtoClassConfig,
} from '@blackjet/swagger';
import fs from 'fs';

// Example 1: Generate UserMembership DTO with relations
const userMembershipFields = extractFieldsFromDrizzleTableWithRelations(
  MainSchema.userMemberships,
  {
    excludeFields: ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase: true,
    includeRelations: true,
    relations: {
      user: {
        relationName: 'user',
        type: 'one',
        referencedClassName: 'UserDto',
      },
      membership: {
        relationName: 'membership', 
        type: 'one',
        referencedClassName: 'MembershipDto',
      },
    },
  }
);

// Add custom relation fields if needed
userMembershipFields.push(
  RelationFieldHelpers.oneToMany('addons', 'UserMembershipAddonDto', 'User membership addons')
);

const userMembershipDtoConfig: DtoClassConfig = {
  className: 'UserMembershipWithRelationsDto',
  description: 'User membership with related data',
  fields: userMembershipFields,
};

// Generate the code
let code = generateDtoClassCode(userMembershipDtoConfig);
code = code.replace(
  "import { ApiProperty } from '@nestjs/swagger';",
  `import { ApiProperty } from '@blackjet/swagger';
import { UserDto } from '../user/dtos/user.dto';
import { MembershipDto } from './membership.dto';
import { UserMembershipAddonDto } from './user-membership-addon.dto';`
);

const output = `// Auto-generated DTO with relations
// Run: npx tsx ${__filename} to regenerate

${code}`;

fs.writeFileSync('user-membership-with-relations.dto.ts', output);
console.log('✅ Generated UserMembershipWithRelationsDto');

// Example 2: Generate a custom DTO with specific relations
const customDtoConfig: DtoClassConfig = {
  className: 'UserProfileDto',
  description: 'User profile with memberships and preferences',
  fields: [
    // Base user fields
    { name: 'id', type: String, description: 'User ID' },
    { name: 'email', type: String, description: 'User email' },
    { name: 'firstName', type: String, nullable: true },
    { name: 'lastName', type: String, nullable: true },
    
    // Add relations
    RelationFieldHelpers.oneToOne('profile', 'UserProfilePictureDto', 'User profile picture'),
    RelationFieldHelpers.oneToMany('memberships', 'UserMembershipDto', 'User memberships'),
    RelationFieldHelpers.oneToOne('preferences', 'UserPreferenceDto', 'User preferences'),
    
    // Computed field
    {
      name: 'activeMembership',
      type: Object,
      nullable: true,
      description: 'Currently active membership',
      apiPropertyOptions: {
        type: 'UserMembershipDto',
      },
    },
  ],
};

const profileCode = generateDtoClassCode(customDtoConfig);
console.log('\n📄 Custom User Profile DTO:\n');
console.log(profileCode);