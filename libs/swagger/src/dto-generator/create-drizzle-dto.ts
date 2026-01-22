import { Type } from '@nestjs/common';
import { ApiProperty, ApiPropertyOptions } from '@nestjs/swagger';

import { RelationFieldHelpers } from './dto-generator-relations.helper';
import {
  generateDtoFromDrizzleTable,
  type DrizzleTableSchema,
  type DtoFieldConfig,
} from './dto-generator.helper';

/**
 * Options for creating a DTO from Drizzle schema
 */
export interface CreateDrizzleDtoOptions {
  /** Fields to exclude from the DTO */
  excludeFields?: string[];
  /** Whether to include relations */
  includeRelations?: boolean;
  /** Whether to use camelCase for field names */
  useCamelCase?: boolean;
  /** Additional fields to add to the DTO */
  additionalFields?: DtoFieldConfig[];
  /** Relations to include */
  relations?: {
    [key: string]: {
      type: 'one' | 'many';
      dto: Type<unknown> | string;
      description?: string;
    };
  };
  /** Custom field transformations */
  fieldTransformers?: {
    [fieldName: string]: (field: DtoFieldConfig) => DtoFieldConfig;
  };
  /** Fields to make optional (nullable) */
  optionalFields?: string[];
  /** Custom examples for fields */
  fieldExamples?: {
    [fieldName: string]: unknown;
  };
}

/**
 * Creates a DTO class from a Drizzle table schema with advanced customization options
 *
 * @param tableSchema - The Drizzle table schema (e.g., from pgTable)
 * @param options - Optional configuration for DTO generation
 * @returns A class constructor that can be extended
 *
 * @example
 * ```typescript
 * import { MainSchema } from '@blackjet/database';
 * import { createDrizzleDto } from '@blackjet/swagger';
 *
 * // Basic usage - creates a DTO with all table fields
 * export class UserDto extends createDrizzleDto(MainSchema.users) {}
 *
 * // Exclude specific fields
 * export class UserResponseDto extends createDrizzleDto(MainSchema.users, {
 *   excludeFields: ['password', 'deletedAt', 'refreshToken']
 * }) {}
 *
 * // Add relations
 * export class UserWithRelationsDto extends createDrizzleDto(MainSchema.users, {
 *   excludeFields: ['password'],
 *   relations: {
 *     profile: { type: 'one', dto: UserProfileDto },
 *     posts: { type: 'many', dto: PostDto, description: 'User posts' }
 *   }
 * }) {}
 *
 * // Make fields optional
 * export class UpdateUserDto extends createDrizzleDto(MainSchema.users, {
 *   excludeFields: ['id', 'createdAt', 'modifiedAt'],
 *   optionalFields: ['email', 'firstName', 'lastName']
 * }) {}
 *
 * // Custom field transformations
 * export class UserCustomDto extends createDrizzleDto(MainSchema.users, {
 *   fieldTransformers: {
 *     email: (field) => ({
 *       ...field,
 *       description: 'User email address',
 *       example: 'user@example.com'
 *     })
 *   }
 * }) {}
 *
 * // Add custom fields not in the database
 * export class UserExtendedDto extends createDrizzleDto(MainSchema.users, {
 *   additionalFields: [
 *     {
 *       name: 'fullName',
 *       type: String,
 *       description: 'Computed full name',
 *       example: 'John Doe'
 *     }
 *   ]
 * }) {}
 * ```
 */
export function createDrizzleDto<TSchema extends DrizzleTableSchema>(
  tableSchema: TSchema,
  options: CreateDrizzleDtoOptions = {},
) {
  const {
    excludeFields = ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase = true,
    additionalFields = [],
    relations = {},
    fieldTransformers = {},
    optionalFields = [],
    fieldExamples = {},
  } = options;

  // Generate base config from Drizzle table
  const baseConfig = generateDtoFromDrizzleTable(
    tableSchema,
    'DynamicDto', // Temporary name, will be overridden
    { excludeFields, useCamelCase },
  );

  // Apply field transformations
  let fields = baseConfig.fields.map(field => {
    // Apply optional fields
    if (optionalFields.includes(field.name)) {
      field.nullable = true;
    }

    // Apply custom examples
    if (fieldExamples[field.name] !== undefined) {
      field.example = fieldExamples[field.name];
    }

    // Apply custom transformers
    if (fieldTransformers[field.name]) {
      return fieldTransformers[field.name](field);
    }

    return field;
  });

  // Add relations
  Object.entries(relations).forEach(([fieldName, relation]) => {
    const relationField =
      relation.type === 'one'
        ? RelationFieldHelpers.oneToOne(fieldName, relation.dto, relation.description)
        : RelationFieldHelpers.oneToMany(fieldName, relation.dto, relation.description);

    fields.push(relationField);
  });

  // Add additional fields
  fields = fields.concat(additionalFields);

  // Create a map to store property decorators
  const propertyDecorators = new Map<string, ApiPropertyOptions>();

  // Prepare ApiProperty options for each field
  fields.forEach(field => {
    const propertyOptions = {
      description: field.description,
      example: field.example,
      nullable: field.nullable,
      type:
        field.type === Object && field.apiPropertyOptions?.type
          ? field.apiPropertyOptions.type
          : field.type,
      isArray: field.isArray,
      ...field.apiPropertyOptions,
    };

    // Remove undefined values
    Object.keys(propertyOptions).forEach(key => {
      if ((propertyOptions as Record<string, unknown>)[key] === undefined) {
        delete (propertyOptions as Record<string, unknown>)[key];
      }
    });

    propertyDecorators.set(field.name, propertyOptions as ApiPropertyOptions);
  });

  // Create the DTO class with proper property initialization
  class DynamicDrizzleDto {
    constructor() {
      // Initialize properties in constructor
      fields.forEach(field => {
        (this as Record<string, unknown>)[field.name] = field.nullable ? null : undefined;
      });
    }
  }

  // Apply decorators to the prototype
  fields.forEach(field => {
    const options = propertyDecorators.get(field.name)!;

    // Define property on prototype
    Object.defineProperty(DynamicDrizzleDto.prototype, field.name, {
      enumerable: true,
      configurable: true,
      writable: true,
      value: undefined,
    });

    // Apply ApiProperty decorator manually
    ApiProperty(options)(DynamicDrizzleDto.prototype, field.name);
  });

  return DynamicDrizzleDto;
}

/**
 * Creates a partial DTO (all fields optional) from a Drizzle table schema
 *
 * @param tableSchema - The Drizzle table schema (e.g., from pgTable)
 * @param options - Optional configuration for DTO generation
 * @returns A class constructor with all fields marked as optional/nullable
 *
 * @example
 * ```typescript
 * import { MainSchema } from '@blackjet/database';
 * import { createPartialDrizzleDto } from '@blackjet/swagger';
 *
 * // All fields become optional (nullable)
 * export class UpdateUserDto extends createPartialDrizzleDto(MainSchema.users) {}
 *
 * // Exclude certain fields and make the rest optional
 * export class PatchUserDto extends createPartialDrizzleDto(MainSchema.users, {
 *   excludeFields: ['id', 'email', 'password', 'createdAt', 'modifiedAt']
 * }) {}
 *
 * // Add relations to partial DTO
 * export class UpdateUserWithRelationsDto extends createPartialDrizzleDto(MainSchema.users, {
 *   excludeFields: ['password'],
 *   relations: {
 *     profile: { type: 'one', dto: UpdateProfileDto }
 *   }
 * }) {}
 * ```
 */
export function createPartialDrizzleDto<TSchema extends DrizzleTableSchema>(
  tableSchema: TSchema,
  options: CreateDrizzleDtoOptions = {},
) {
  // Make all fields optional by default
  const partialOptions = { ...options };

  // Get all fields to make them optional
  const baseConfig = generateDtoFromDrizzleTable(tableSchema, 'PartialDto', {
    excludeFields: partialOptions.excludeFields || ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase: partialOptions.useCamelCase !== false,
  });

  // Add all field names to optionalFields
  const allFieldNames = baseConfig.fields.map(f => f.name);
  partialOptions.optionalFields = [...(partialOptions.optionalFields || []), ...allFieldNames];

  return createDrizzleDto(tableSchema, partialOptions);
}

/**
 * Creates a pick DTO (only selected fields) from a Drizzle table schema
 *
 * @param tableSchema - The Drizzle table schema (e.g., from pgTable)
 * @param pickFields - Array of field names to include in the DTO
 * @param options - Optional configuration for DTO generation
 * @returns A class constructor with only the specified fields
 *
 * @example
 * ```typescript
 * import { MainSchema } from '@blackjet/database';
 * import { createPickDrizzleDto } from '@blackjet/swagger';
 *
 * // Pick only specific fields
 * export class UserBasicDto extends createPickDrizzleDto(
 *   MainSchema.users,
 *   ['id', 'email', 'firstName', 'lastName']
 * ) {}
 *
 * // Pick fields and use camelCase
 * export class UserSummaryDto extends createPickDrizzleDto(
 *   MainSchema.users,
 *   ['id', 'first_name', 'last_name', 'avatar_url'],
 *   { useCamelCase: true } // Will convert to firstName, lastName, avatarUrl
 * ) {}
 *
 * // Pick fields and add relations
 * export class UserWithProfileDto extends createPickDrizzleDto(
 *   MainSchema.users,
 *   ['id', 'email', 'firstName'],
 *   {
 *     relations: {
 *       profile: { type: 'one', dto: UserProfileDto }
 *     }
 *   }
 * ) {}
 * ```
 */
export function createPickDrizzleDto<TSchema extends DrizzleTableSchema>(
  tableSchema: TSchema,
  pickFields: string[],
  options: Omit<CreateDrizzleDtoOptions, 'excludeFields'> = {},
) {
  // Get all field names and exclude those not in pickFields
  const allFields = Object.keys(tableSchema).filter(key => !key.startsWith('_'));
  const excludeFields = allFields.filter(field => !pickFields.includes(field));

  return createDrizzleDto(tableSchema, {
    ...options,
    excludeFields,
  });
}

/**
 * Creates an omit DTO (exclude selected fields) from a Drizzle table schema
 *
 * @param tableSchema - The Drizzle table schema (e.g., from pgTable)
 * @param omitFields - Array of field names to exclude from the DTO
 * @param options - Optional configuration for DTO generation
 * @returns A class constructor with all fields except the omitted ones
 *
 * @example
 * ```typescript
 * import { MainSchema } from '@blackjet/database';
 * import { createOmitDrizzleDto } from '@blackjet/swagger';
 *
 * // Omit sensitive fields
 * export class UserPublicDto extends createOmitDrizzleDto(
 *   MainSchema.users,
 *   ['password', 'refreshToken', 'deletedAt']
 * ) {}
 *
 * // Omit fields and add relations
 * export class UserWithPostsDto extends createOmitDrizzleDto(
 *   MainSchema.users,
 *   ['password', 'refreshToken'],
 *   {
 *     relations: {
 *       posts: { type: 'many', dto: PostDto, description: 'User posts' }
 *     }
 *   }
 * ) {}
 *
 * // Omit fields beyond the default excluded ones
 * export class UserMinimalDto extends createOmitDrizzleDto(
 *   MainSchema.users,
 *   ['password', 'email', 'phone', 'address'], // These are in addition to default excludes
 *   {
 *     excludeFields: [] // Override default excludes if needed
 *   }
 * ) {}
 * ```
 */
export function createOmitDrizzleDto<TSchema extends DrizzleTableSchema>(
  tableSchema: TSchema,
  omitFields: string[],
  options: CreateDrizzleDtoOptions = {},
) {
  const { excludeFields = ['created_at', 'modified_at', 'deleted_at'] } = options;

  return createDrizzleDto(tableSchema, {
    ...options,
    excludeFields: [...excludeFields, ...omitFields],
  });
}
