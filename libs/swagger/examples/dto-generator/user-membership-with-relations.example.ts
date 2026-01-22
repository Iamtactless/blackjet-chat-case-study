/**
 * Example: UserMembership DTO with Relations
 * This shows how to generate a DTO that includes related entities
 */

import { MainSchema } from '@blackjet/database';
import {
  generateDtoClassCode,
  generateDtoFromDrizzleTable,
  RelationFieldHelpers,
} from '@blackjet/swagger';

// Step 1: Generate base DTO from Drizzle table
const baseDtoConfig = generateDtoFromDrizzleTable(
  MainSchema.userMemberships,
  'UserMembershipWithRelationsDto',
  {
    description: 'User membership with related entities',
    excludeFields: ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase: true,
  },
);

// Step 2: Add relation fields
baseDtoConfig.fields.push(
  // One-to-one relations
  RelationFieldHelpers.oneToOne('user', 'UserDto', 'The user who owns this membership'),
  RelationFieldHelpers.oneToOne('membership', 'MembershipDto', 'The membership plan details'),

  // One-to-many relations
  RelationFieldHelpers.oneToMany('addons', 'UserMembershipAddonDto', 'Additional features/addons'),
  RelationFieldHelpers.oneToMany('transactions', 'TransactionDto', 'Payment transactions'),

  // Custom computed fields
  {
    name: 'isActive',
    type: Boolean,
    description: 'Whether the membership is currently active',
    example: true,
  },
  {
    name: 'daysUntilRenewal',
    type: Number,
    description: 'Number of days until next renewal',
    example: 30,
  },
);

// Step 3: Generate the code
let code = generateDtoClassCode(baseDtoConfig);

// Fix imports for our context
code = code.replace(
  "import { ApiProperty } from '@nestjs/swagger';",
  `import { ApiProperty } from '@blackjet/swagger';

// Import related DTOs
import { UserDto } from '../../../user/dtos/user.dto';
import { MembershipDto } from './membership.dto';
import { UserMembershipAddonDto } from './user-membership-addon.dto';
import { TransactionDto } from '../../../payment/dtos/transaction.dto';`,
);

console.log('Generated UserMembership DTO with Relations:');
console.log(code);

// Example usage in a response DTO:
const responseExample = `
import { BaseResponseDto, ApiProperty } from '@blackjet/swagger';
import { UserMembershipWithRelationsDto } from './user-membership-with-relations.dto';

export class GetUserMembershipDetailResponseDto extends BaseResponseDto {
  @ApiProperty({
    description: 'User membership with all related data',
    type: UserMembershipWithRelationsDto,
  })
  data?: UserMembershipWithRelationsDto;
}

// In your service:
async getUserMembershipWithRelations(id: string): Promise<UserMembershipWithRelationsDto> {
  const membership = await db.query.userMemberships.findFirst({
    where: eq(userMemberships.id, id),
    with: {
      user: true,
      membership: true,
      addons: true,
      transactions: {
        limit: 10,
        orderBy: desc(transactions.createdAt),
      },
    },
  });

  return {
    ...membership,
    isActive: membership.endedAt === null && membership.nextRenewalDate > new Date(),
    daysUntilRenewal: Math.floor(
      (membership.nextRenewalDate.getTime() - Date.now()) / (1000 * 60 * 60 * 24)
    ),
  };
}
`;

console.log('\n\nExample usage:');
console.log(responseExample);
