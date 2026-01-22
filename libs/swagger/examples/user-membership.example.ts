import {
  DtoClassConfig,
  DtoFieldConfig,
  DtoFieldHelpers,
  generateDtoClassCode,
} from '../src/dto-generator';

/**
 * Example: Generate GetUserMembershipDataDto
 */

// First, define the MembershipInfo nested type fields
const membershipInfoFields: DtoFieldConfig[] = [
  DtoFieldHelpers.id('id', 'Membership ID'),
  DtoFieldHelpers.string('name', 'Membership name', 'Premium Membership'),
  {
    ...DtoFieldHelpers.timestamp('adminDisabledAt', 'Admin disabled timestamp'),
    nullable: true,
  },
  DtoFieldHelpers.timestamp('createdAt', 'Creation timestamp'),
  DtoFieldHelpers.timestamp('modifiedAt', 'Last modification timestamp'),
];

// Define the main DTO fields
const userMembershipFields: DtoFieldConfig[] = [
  DtoFieldHelpers.id('id', 'User membership ID'),
  DtoFieldHelpers.id('userId', 'User ID'),
  DtoFieldHelpers.id('membershipId', 'Membership ID'),
  DtoFieldHelpers.decimal('price', 'Membership price'),
  DtoFieldHelpers.timestamp('nextRenewalDate', 'Next renewal date'),
  DtoFieldHelpers.timestamp('nextAwardDate', 'Next award date'),
  DtoFieldHelpers.timestamp('activationDate', 'Activation date'),
  DtoFieldHelpers.timestamp('purchasedAt', 'Purchase date'),
  DtoFieldHelpers.id('userLoggedInformationId', 'User logged information ID'),
  {
    ...DtoFieldHelpers.timestamp('endedAt', 'End date'),
    nullable: true,
  },
  DtoFieldHelpers.timestamp('createdAt', 'Creation timestamp'),
  DtoFieldHelpers.timestamp('modifiedAt', 'Last modification timestamp'),
  {
    name: 'membership',
    type: Object,
    description: 'Membership details',
    nestedType: Object, // In real usage, this would be the MembershipInfo class
  },
];

// Generate the DTO configuration
const userMembershipDtoConfig: DtoClassConfig = {
  className: 'GetUserMembershipDataDto',
  description: 'User membership data with related membership information',
  fields: userMembershipFields,
};

// Generate the code
const generatedCode = generateDtoClassCode(userMembershipDtoConfig);

// Example of how to use this in practice:
console.log('Generated DTO Code:');
console.log(generatedCode);

/**
 * Example: Creating DTOs from Drizzle schema patterns
 */
export function createDtoFromDrizzleTable(
  tableName: string,
  columns: Record<string, any>,
  relations?: Record<string, any>,
): DtoClassConfig {
  const fields: DtoFieldConfig[] = [];

  // Process columns
  Object.entries(columns).forEach(([columnName, columnDef]) => {
    // This is a simplified example - you'd need to parse the actual Drizzle column definition
    const field = createFieldFromColumn(columnName, columnDef);
    if (field) {
      fields.push(field);
    }
  });

  // Process relations if any
  if (relations) {
    Object.entries(relations).forEach(([relationName, relationDef]) => {
      const field = createFieldFromRelation(relationName, relationDef);
      if (field) {
        fields.push(field);
      }
    });
  }

  return {
    className: `${toPascalCase(tableName)}Dto`,
    fields,
  };
}

function createFieldFromColumn(name: string, columnDef: any): DtoFieldConfig | null {
  // Simplified column type detection
  if (name === 'id' || name.endsWith('Id')) {
    return DtoFieldHelpers.id(name);
  }

  if (name.endsWith('At') || name.includes('Date')) {
    return DtoFieldHelpers.timestamp(name);
  }

  if (name === 'price' || name.includes('amount')) {
    return DtoFieldHelpers.decimal(name);
  }

  // Default to string
  return DtoFieldHelpers.string(name);
}

function createFieldFromRelation(name: string, relationDef: any): DtoFieldConfig | null {
  return DtoFieldHelpers.relation(name, Object);
}

function toPascalCase(str: string): string {
  return str
    .split(/[-_\s]+/)
    .map(word => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join('');
}
