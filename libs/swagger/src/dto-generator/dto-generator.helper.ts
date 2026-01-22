import { getTableColumns } from '@blackjet/database';
import { Logger, Type } from '@nestjs/common';
import { ApiProperty, type ApiPropertyOptions } from '@nestjs/swagger';

const logger = new Logger();

/**
 * Supported field types
 */
export type FieldType =
  | StringConstructor
  | NumberConstructor
  | BooleanConstructor
  | DateConstructor
  | ObjectConstructor
  | Type<unknown>;

/**
 * Configuration for DTO field generation
 */
export interface DtoFieldConfig {
  /**
   * The field name
   */
  name: string;

  /**
   * The field type (string, number, boolean, Date, etc.)
   */
  type: FieldType;

  /**
   * Whether the field is optional/nullable
   */
  nullable?: boolean;

  /**
   * Custom description for the field
   */
  description?: string;

  /**
   * Example value for the field
   */
  example?: unknown;

  /**
   * Whether this field is an array
   */
  isArray?: boolean;

  /**
   * For nested objects, the type constructor
   */
  nestedType?: Type<unknown>;

  /**
   * Additional ApiProperty options
   */
  apiPropertyOptions?: ApiPropertyOptions;
}

/**
 * Configuration for generating a DTO class
 */
export interface DtoClassConfig {
  /**
   * The name of the DTO class
   */
  className: string;

  /**
   * Array of field configurations
   */
  fields: DtoFieldConfig[];

  /**
   * Optional class description
   */
  description?: string;
}

/**
 * Type mapping from database types to TypeScript types
 */
export const DB_TO_TS_TYPE_MAP: Record<string, FieldType> = {
  // String types
  text: String,
  varchar: String,
  char: String,
  uuid: String,
  json: Object,
  jsonb: Object,

  // Number types
  integer: Number,
  int: Number,
  bigint: Number,
  decimal: String, // Use string for decimal to avoid precision loss
  numeric: String,
  real: Number,
  'double precision': Number,
  smallint: Number,

  // Boolean
  boolean: Boolean,
  bool: Boolean,

  // Date types
  timestamp: Date,
  timestamptz: Date,
  'timestamp with time zone': Date,
  'timestamp without time zone': Date,
  date: Date,
  time: String,
  timetz: String,
};

/**
 * Generate ApiPropertyOptions based on field configuration
 */
export function generateApiPropertyOptions(field: DtoFieldConfig): ApiPropertyOptions {
  const baseOptions: ApiPropertyOptions = {
    description: field.description || `${field.name} field`,
    required: !field.nullable,
  };

  // Merge any custom options first (before we set other properties)
  if (field.apiPropertyOptions) {
    Object.assign(baseOptions, field.apiPropertyOptions);
  }

  // Always set nullable based on field configuration
  baseOptions.nullable = field.nullable === true;

  if (field.example !== undefined) {
    baseOptions.example = field.example;
  }

  if (field.isArray) {
    baseOptions.isArray = true;
    baseOptions.type = field.nestedType || field.type;
  } else if (field.nestedType) {
    baseOptions.type = field.nestedType;
  } else if (field.type === Date) {
    baseOptions.type = Date;
  } else if (field.type === Boolean) {
    baseOptions.type = Boolean;
  } else if (field.type === Number) {
    baseOptions.type = Number;
  } else if (field.type === String) {
    baseOptions.type = String;
  } else if (field.type === Object) {
    baseOptions.type = Object;
  }

  return baseOptions as ApiPropertyOptions;
}

/**
 * Generate a DTO class with ApiProperty decorators
 * @param config - The DTO class configuration
 * @returns A class constructor with all properties decorated
 */
export function generateDtoClass(config: DtoClassConfig): Type<unknown> {
  // Create a class with proper constructor and properties
  const GeneratedDto = class {
    static readonly name = config.className;

    constructor() {
      // Initialize properties to ensure they exist on the instance
      config.fields.forEach(field => {
        (this as Record<string, unknown>)[field.name] = undefined;
      });
    }
  };

  // Set the display name for better debugging
  Object.defineProperty(GeneratedDto, 'name', {
    value: config.className,
    configurable: true,
  });

  // Add each field with ApiProperty decorator
  config.fields.forEach(field => {
    const apiPropertyOptions = generateApiPropertyOptions(field);

    // First, create a property descriptor
    const descriptor: PropertyDescriptor = {
      enumerable: true,
      configurable: true,
      writable: true,
      value: undefined,
    };

    // Define the property on the prototype
    Object.defineProperty(GeneratedDto.prototype, field.name, descriptor);

    // Apply the ApiProperty decorator
    ApiProperty(apiPropertyOptions)(GeneratedDto.prototype, field.name);
  });

  return GeneratedDto as Type<unknown>;
}

/**
 * Generate a DTO class code string (for code generation purposes)
 * @param config - The DTO class configuration
 * @returns TypeScript code as a string
 */
export function generateDtoClassCode(config: DtoClassConfig): string {
  const imports = new Set<string>();
  // Note: When using in @blackjet/swagger context, you may need to replace this import
  imports.add("import { ApiProperty } from '@nestjs/swagger';");

  const fieldDefinitions = config.fields
    .map(field => {
      const options = generateApiPropertyOptions(field);

      // Create a custom replacer for JSON.stringify to handle function types
      const optionsStr = JSON.stringify(
        options,
        (key, value) => {
          if (key === 'type' && typeof value === 'function') {
            return `__TYPE_${value.name}__`;
          }
          return value;
        },
        2,
      )
        // Replace the placeholder strings with actual type references
        .replace(/"__TYPE_(\w+)__"/g, (_match, type) => {
          return type;
        })
        // Also handle any remaining string type references
        .replace(/"type":\s*"(\w+)"/g, (match, type) => {
          if (['Date', 'String', 'Number', 'Boolean', 'Object'].includes(type)) {
            return `"type": ${type}`;
          }
          return match;
        });

      const nullableMarker = field.nullable ? '?' : '!';
      const typeStr = getTypeString(field);

      return `  @ApiProperty(${optionsStr})
  ${field.name}${nullableMarker}: ${typeStr};`;
    })
    .join('\n\n');

  const classDescription = config.description ? `/**\n * ${config.description}\n */\n` : '';

  return `${Array.from(imports).join('\n')}

${classDescription}export class ${config.className} {
${fieldDefinitions}
}`;
}

/**
 * Get TypeScript type string from field configuration
 */
function getTypeString(field: DtoFieldConfig): string {
  let baseType: string;

  if (field.type === String) {
    baseType = 'string';
  } else if (field.type === Number) {
    baseType = 'number';
  } else if (field.type === Boolean) {
    baseType = 'boolean';
  } else if (field.type === Date) {
    baseType = 'Date';
  } else if (field.type === Object || field.nestedType) {
    // For nested types, try to get the constructor name
    const typeName = field.nestedType
      ? (field.nestedType as { name?: string }).name || 'object'
      : 'object';
    baseType = typeName;
  } else {
    baseType = 'unknown';
  }

  if (field.isArray) {
    baseType = `${baseType}[]`;
  }

  if (field.nullable) {
    baseType = `${baseType} | null`;
  }

  return baseType;
}

/**
 * Helper to create field config from common patterns
 */
export const DtoFieldHelpers = {
  id: (name: string = 'id', description?: string): DtoFieldConfig => ({
    name,
    type: String,
    description: description || `The ${name}`,
    example: '123e4567-e89b-12d3-a456-426614174000',
  }),

  timestamp: (name: string, description?: string): DtoFieldConfig => ({
    name,
    type: Date,
    description: description || `${name} timestamp`,
    example: new Date().toISOString(),
  }),

  decimal: (name: string, description?: string): DtoFieldConfig => ({
    name,
    type: String,
    description: description || `${name} decimal value`,
    example: '99.99',
  }),

  boolean: (name: string, description?: string): DtoFieldConfig => ({
    name,
    type: Boolean,
    description: description || `${name} flag`,
    example: false,
  }),

  string: (name: string, description?: string, example?: string): DtoFieldConfig => ({
    name,
    type: String,
    description: description || `${name} value`,
    example: example || `Example ${name}`,
  }),

  number: (name: string, description?: string, example?: number): DtoFieldConfig => ({
    name,
    type: Number,
    description: description || `${name} value`,
    example: example || 0,
  }),

  relation: (name: string, type: Type<unknown>, description?: string): DtoFieldConfig => ({
    name,
    type: Object,
    nestedType: type,
    description: description || `Related ${name}`,
  }),

  array: (name: string, itemType: FieldType, description?: string): DtoFieldConfig => ({
    name,
    type: itemType,
    isArray: true,
    description: description || `Array of ${name}`,
  }),
};

/**
 * Drizzle column type information
 */
export interface DrizzleColumnInfo {
  name: string;
  dataType: string;
  notNull: boolean;
  hasDefault: boolean;
  isPrimaryKey?: boolean;
  isUnique?: boolean;
  references?: unknown;
}

/**
 * Extract column information from a Drizzle column
 */
function extractColumnInfo(columnName: string, column: unknown): DrizzleColumnInfo | null {
  try {
    // Handle null or undefined columns
    if (!column) {
      return null;
    }

    // Type assertion for column object from getTableColumns
    const columnObj = column as {
      config?: Record<string, unknown>;
      dataType?: string;
      notNull?: boolean;
      hasDefault?: boolean;
      default?: unknown;
      primary?: boolean;
      isUnique?: boolean;
      references?: unknown;
      columnType?: string;
    } & Record<string, unknown>;

    // Extract metadata from the column object returned by getTableColumns
    // Try to get data from the column object directly
    let dataType = columnObj.dataType || columnObj.columnType;
    let notNull = columnObj.notNull;
    let hasDefault = columnObj.hasDefault || columnObj.default !== undefined;
    let primaryKey = columnObj.primary || columnObj.isPrimaryKey;
    let unique = columnObj.isUnique;
    let references = columnObj.references;

    // Check if column has a getSQLType method (common in Drizzle columns)
    if (!dataType && typeof columnObj.getSQLType === 'function') {
      dataType = columnObj.getSQLType();
    }

    // If config property exists, check there as well
    if (columnObj.config && typeof columnObj.config === 'object') {
      const config = columnObj.config as Record<string, unknown>;
      dataType = dataType || (config.dataType as string);
      notNull = notNull ?? config.notNull === true;
      hasDefault = hasDefault || config.hasDefault === true || config.default !== undefined;
      primaryKey = primaryKey ?? config.primaryKey === true;
      unique = unique ?? config.isUnique === true;
      references = references || config.references;
    }

    // If still no dataType, return null
    if (!dataType) {
      logger.warn(`No dataType found for column ${columnName}`, { column: columnObj });
      return null;
    }

    return {
      name: columnName,
      dataType: dataType as string,
      notNull: notNull === true,
      hasDefault: hasDefault === true,
      isPrimaryKey: primaryKey === true,
      isUnique: unique === true,
      references: references,
    };
  } catch (error) {
    logger.warn(`Failed to extract column info for ${columnName}:`, error);
    return null;
  }
}

/**
 * Convert Drizzle data type to TypeScript type
 */
function drizzleTypeToTsType(dataType: string): FieldType {
  const typeMap: Record<string, FieldType> = {
    // String types
    uuid: String,
    varchar: String,
    text: String,
    char: String,

    // Number types
    integer: Number,
    int: Number,
    bigint: Number,
    smallint: Number,
    real: Number,
    'double precision': Number,
    decimal: String, // String to preserve precision
    numeric: String,

    // Boolean
    boolean: Boolean,
    bool: Boolean,

    // Date/Time
    timestamp: Date,
    timestamptz: Date,
    'timestamp with time zone': Date,
    'timestamp without time zone': Date,
    date: Date,
    time: String,
    timetz: String,

    // JSON
    json: Object,
    jsonb: Object,
  };

  const mappedType = typeMap[dataType.toLowerCase()];
  return mappedType || String;
}

/**
 * Convert column name from snake_case to camelCase
 */
function snakeToCamel(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase() as string);
}

/**
 * Generate field description based on column info
 */
function generateFieldDescription(columnName: string, columnInfo: DrizzleColumnInfo): string {
  const parts: string[] = [];

  // Add basic description
  const readableName = columnName.replace(/_/g, ' ').replace(/\b\w/g, l => l.toUpperCase());
  parts.push(readableName);

  // Add metadata
  if (columnInfo.isPrimaryKey) {
    parts.push('(Primary Key)');
  }
  if (columnInfo.isUnique) {
    parts.push('(Unique)');
  }

  return parts.join(' ');
}

/**
 * Drizzle table schema type - supports any Drizzle table created with pgTable, mysqlTable, etc.
 * This is a generic type that accepts the table object returned by Drizzle's table creation functions.
 */
export type DrizzleTableSchema = Parameters<typeof getTableColumns>[0];

/**
 * Extract field configurations from a Drizzle table schema
 * @param tableSchema - The Drizzle table schema object (from pgTable)
 * @param options - Configuration options for extraction
 */
export function extractFieldsFromDrizzleTable(
  tableSchema: DrizzleTableSchema,
  options?: {
    excludeFields?: string[];
    includeRelations?: boolean;
    useCamelCase?: boolean;
  },
): DtoFieldConfig[] {
  const {
    excludeFields = ['created_at', 'modified_at', 'deleted_at'], // Use snake_case for exclusion
    // includeRelations = false, // TODO: Implement relation handling
    useCamelCase = true,
  } = options || {};

  const fields: DtoFieldConfig[] = [];

  try {
    // Extract columns using Drizzle's getTableColumns helper
    const columns = getTableColumns(tableSchema);

    Object.entries(columns).forEach(([columnName, column]) => {
      // Skip excluded fields
      if (excludeFields.includes(columnName)) {
        return;
      }

      const columnInfo = extractColumnInfo(columnName, column);
      if (!columnInfo) {
        logger.warn(`Failed to extract column info for ${columnName}`);
        return;
      }

      const fieldName = useCamelCase ? snakeToCamel(columnName) : columnName;
      const tsType = drizzleTypeToTsType(columnInfo.dataType);

      // Create field configuration
      const fieldConfig: DtoFieldConfig = {
        name: fieldName,
        type: tsType,
        nullable: !columnInfo.notNull || columnInfo.hasDefault,
        description: generateFieldDescription(columnName, columnInfo),
      };

      // Add example based on type
      if (columnInfo.isPrimaryKey && columnInfo.dataType === 'uuid') {
        fieldConfig.example = '123e4567-e89b-12d3-a456-426614174000';
      } else if (tsType === Date) {
        fieldConfig.example = new Date().toISOString();
      } else if (tsType === Boolean) {
        fieldConfig.example = false;
      } else if (tsType === Number) {
        fieldConfig.example = 0;
      } else if (columnInfo.dataType === 'decimal' || columnInfo.dataType === 'numeric') {
        fieldConfig.example = '0.00';
      }

      fields.push(fieldConfig);
    });

    // TODO: Handle relations if includeRelations is true
    // This would require access to the relations definitions
  } catch (error) {
    logger.error('Failed to extract fields from Drizzle table:', error);
  }

  return fields;
}

/**
 * Generate DTO from Drizzle table schema
 * @param tableSchema - The Drizzle table schema
 * @param className - The name for the generated DTO class
 * @param options - Additional options
 */
export function generateDtoFromDrizzleTable(
  tableSchema: DrizzleTableSchema,
  className: string,
  options?: {
    description?: string;
    excludeFields?: string[];
    includeRelations?: boolean;
    useCamelCase?: boolean;
  },
): DtoClassConfig {
  const fields = extractFieldsFromDrizzleTable(tableSchema, options);

  return {
    className,
    description: options?.description,
    fields,
  };
}
