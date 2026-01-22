import { Type } from '@nestjs/common';
import { z } from 'zod';

import {
  type DrizzleTableSchema,
  type DtoFieldConfig,
  extractFieldsFromDrizzleTable,
  type FieldType,
} from './dto-generator.helper';

/**
 * Drizzle relation configuration
 */
export interface DrizzleRelation {
  relationName: string;
  type: 'one' | 'many';
  referencedTable?: DrizzleTableSchema;
  referencedClassName?: string;
}

/**
 * Options for extracting fields with relations
 */
export interface ExtractFieldsWithRelationsOptions {
  excludeFields?: string[];
  useCamelCase?: boolean;
  includeRelations?: boolean;
  relations?: Record<string, DrizzleRelation>;
  relationDtoMap?: Record<string, string>; // Map table name to DTO class name
}

/**
 * Extract fields from Drizzle table including relations
 */
export function extractFieldsFromDrizzleTableWithRelations(
  tableSchema: DrizzleTableSchema,
  options: ExtractFieldsWithRelationsOptions = {},
): DtoFieldConfig[] {
  const {
    excludeFields = ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase = true,
    includeRelations = false,
    relations = {},
    relationDtoMap = {},
  } = options;

  // Get base fields
  const fields = extractFieldsFromDrizzleTable(tableSchema, {
    excludeFields,
    useCamelCase,
  });

  // Add relation fields if requested
  if (includeRelations && Object.keys(relations).length > 0) {
    Object.entries(relations).forEach(([fieldName, relation]) => {
      const relatedDtoName =
        relation.referencedClassName ||
        relationDtoMap[relation.relationName] ||
        `${relation.relationName.charAt(0).toUpperCase() + relation.relationName.slice(1)}Dto`;

      const field: DtoFieldConfig = {
        name: useCamelCase ? toCamelCase(fieldName) : fieldName,
        type: Object,
        description: `Related ${relation.relationName}`,
        nullable: true,
        isArray: relation.type === 'many',
        apiPropertyOptions: {
          type: (() => {
            // Create a mock class with the proper name
            const RelatedDto = class {};
            Object.defineProperty(RelatedDto, 'name', { value: relatedDtoName });
            return RelatedDto;
          })(),
          isArray: relation.type === 'many',
        },
      };

      fields.push(field);
    });
  }

  return fields;
}

/**
 * Convert snake_case to camelCase
 */
function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
}

/**
 * Extract fields from a Zod schema
 */
export function extractFieldsFromZodSchema(
  schema: z.ZodObject<z.ZodRawShape>,
  options: {
    excludeFields?: string[];
    useCamelCase?: boolean;
  } = {},
): DtoFieldConfig[] {
  const { excludeFields = [], useCamelCase = true } = options;
  const fields: DtoFieldConfig[] = [];
  const shape = schema.shape;

  Object.entries(shape).forEach(([fieldName, fieldSchema]) => {
    if (excludeFields.includes(fieldName)) {
      return;
    }

    const field = parseZodField(fieldName, fieldSchema as z.ZodTypeAny, useCamelCase);
    if (field) {
      fields.push(field);
    }
  });

  return fields;
}

/**
 * Parse a single Zod field
 */
function parseZodField(
  fieldName: string,
  schema: z.ZodTypeAny,
  useCamelCase: boolean,
): DtoFieldConfig | null {
  let type: FieldType = String;
  let nullable = false;
  let isArray = false;
  let description = '';
  let example: unknown;

  // Handle optional fields
  let innerSchema = schema;
  if (schema instanceof z.ZodOptional || schema instanceof z.ZodNullable) {
    nullable = true;
    innerSchema = schema._def.innerType;
  }

  // Handle arrays
  if (innerSchema instanceof z.ZodArray) {
    isArray = true;
    innerSchema = innerSchema._def.type;
  }

  // Determine type
  if (innerSchema instanceof z.ZodString) {
    type = String;
    if (innerSchema._def.checks) {
      const checks = innerSchema._def.checks;
      for (const check of checks) {
        if (check.kind === 'uuid') {
          example = '123e4567-e89b-12d3-a456-426614174000';
        } else if (check.kind === 'email') {
          example = 'user@example.com';
        }
      }
    }
  } else if (innerSchema instanceof z.ZodNumber) {
    type = Number;
    example = 0;
  } else if (innerSchema instanceof z.ZodBoolean) {
    type = Boolean;
    example = false;
  } else if (innerSchema instanceof z.ZodDate) {
    type = Date;
    example = new Date().toISOString();
  } else if (innerSchema instanceof z.ZodObject) {
    type = Object;
  } else if (innerSchema instanceof z.ZodEnum) {
    type = String;
    const values = innerSchema._def.values;
    if (values.length > 0) {
      example = values[0];
      description = `Enum: ${values.join(', ')}`;
    }
  }

  const name = useCamelCase ? toCamelCase(fieldName) : fieldName;

  return {
    name,
    type,
    nullable,
    isArray,
    description: description || `${name} field`,
    example,
  };
}

/**
 * Generate DTO from Zod schema
 */
export function generateDtoFromZodSchema(
  schema: z.ZodObject<z.ZodRawShape>,
  className: string,
  options?: {
    description?: string;
    excludeFields?: string[];
    useCamelCase?: boolean;
  },
) {
  const fields = extractFieldsFromZodSchema(schema, options);

  return {
    className,
    description: options?.description,
    fields,
  };
}

/**
 * Helper to create relation field configurations
 */
export const RelationFieldHelpers = {
  /**
   * Create a one-to-one relation field
   */
  oneToOne: (
    name: string,
    relatedDtoClass: Type<unknown> | string,
    description?: string,
  ): DtoFieldConfig => ({
    name,
    type: Object,
    description: description || `Related ${name}`,
    nullable: true,
    apiPropertyOptions: {
      type:
        typeof relatedDtoClass === 'string'
          ? (() => {
              const Dto = class {};
              Object.defineProperty(Dto, 'name', { value: relatedDtoClass });
              return Dto;
            })()
          : relatedDtoClass,
    },
  }),

  /**
   * Create a one-to-many relation field
   */
  oneToMany: (
    name: string,
    relatedDtoClass: Type<unknown> | string,
    description?: string,
  ): DtoFieldConfig => ({
    name,
    type: Object,
    description: description || `Array of related ${name}`,
    isArray: true,
    nullable: true,
    apiPropertyOptions: {
      type:
        typeof relatedDtoClass === 'string'
          ? (() => {
              const Dto = class {};
              Object.defineProperty(Dto, 'name', { value: relatedDtoClass });
              return Dto;
            })()
          : relatedDtoClass,
      isArray: true,
    },
  }),

  /**
   * Create a polymorphic relation field
   */
  polymorphic: (
    name: string,
    possibleTypes: Array<Type<unknown> | string>,
    description?: string,
  ): DtoFieldConfig => ({
    name,
    type: Object,
    description: description || `Polymorphic ${name} (one of: ${possibleTypes.join(', ')})`,
    nullable: true,
    apiPropertyOptions: {
      oneOf: possibleTypes.map(t => ({
        $ref: `#/components/schemas/${typeof t === 'string' ? t : t.name}`,
      })),
    },
  }),
};
