import {
  DrizzleTableSchema,
  extractFieldsFromDrizzleTable,
  generateDtoFromDrizzleTable,
} from '../dto-generator.helper';

describe('DTO Generator - Drizzle Schema Parsing', () => {
  // Mock Drizzle table schema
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
        is_active: {
          config: {
            dataType: 'boolean',
            notNull: true,
            hasDefault: true,
            default: true,
          },
        },
        price: {
          config: {
            dataType: 'decimal',
            notNull: true,
          },
        },
        created_at: {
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
  } as unknown as DrizzleTableSchema;

  describe('extractFieldsFromDrizzleTable', () => {
    it('should extract fields from a Drizzle table schema', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        excludeFields: [],
      });

      expect(fields).toHaveLength(7);
      expect(fields.find(f => f.name === 'id')).toBeDefined();
      expect(fields.find(f => f.name === 'email')).toBeDefined();
      expect(fields.find(f => f.name === 'firstName')).toBeDefined();
    });

    it('should convert snake_case to camelCase by default', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable);

      const firstNameField = fields.find(f => f.name === 'firstName');
      expect(firstNameField).toBeDefined();
      expect(firstNameField?.name).toBe('firstName');
    });

    it('should preserve snake_case when useCamelCase is false', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        useCamelCase: false,
      });

      const firstNameField = fields.find(f => f.name === 'first_name');
      expect(firstNameField).toBeDefined();
      expect(firstNameField?.name).toBe('first_name');
    });

    it('should exclude specified fields', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        excludeFields: ['created_at', 'deleted_at'],
      });

      expect(fields.find(f => f.name === 'createdAt')).toBeUndefined();
      expect(fields.find(f => f.name === 'deletedAt')).toBeUndefined();
    });

    it('should map Drizzle types to TypeScript types correctly', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        excludeFields: [], // Don't exclude any fields for this test
      });

      const idField = fields.find(f => f.name === 'id');
      expect(idField?.type).toBe(String);

      const isActiveField = fields.find(f => f.name === 'isActive');
      expect(isActiveField?.type).toBe(Boolean);

      const priceField = fields.find(f => f.name === 'price');
      expect(priceField?.type).toBe(String); // Decimal as string

      const createdAtField = fields.find(f => f.name === 'createdAt');
      expect(createdAtField?.type).toBe(Date);
    });

    it('should set nullable correctly based on notNull and hasDefault', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        excludeFields: [], // Don't exclude any fields
      });

      const idField = fields.find(f => f.name === 'id');
      expect(idField?.nullable).toBe(true); // Has default

      const emailField = fields.find(f => f.name === 'email');
      expect(emailField?.nullable).toBe(false); // notNull and no default

      const firstNameField = fields.find(f => f.name === 'firstName');
      expect(firstNameField?.nullable).toBe(true); // Not notNull

      const deletedAtField = fields.find(f => f.name === 'deletedAt');
      expect(deletedAtField?.nullable).toBe(true); // Not notNull
    });

    it('should add appropriate examples based on type', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable, {
        excludeFields: [], // Don't exclude any fields
      });

      const idField = fields.find(f => f.name === 'id');
      expect(idField?.example).toMatch(/^[0-9a-f-]{36}$/);

      const isActiveField = fields.find(f => f.name === 'isActive');
      expect(isActiveField?.example).toBe(false);

      const priceField = fields.find(f => f.name === 'price');
      expect(priceField?.example).toBe('0.00');

      const createdAtField = fields.find(f => f.name === 'createdAt');
      expect(createdAtField?.example).toMatch(/^\d{4}-\d{2}-\d{2}T/);
    });

    it('should generate proper descriptions', () => {
      const fields = extractFieldsFromDrizzleTable(mockUserTable);

      const idField = fields.find(f => f.name === 'id');
      expect(idField?.description).toContain('Id');
      expect(idField?.description).toContain('Primary Key');

      const emailField = fields.find(f => f.name === 'email');
      expect(emailField?.description).toContain('Email');
      expect(emailField?.description).toContain('Unique');
    });

    it('should handle empty table schema gracefully', () => {
      const emptyTable = { _: { columns: {} } } as unknown as DrizzleTableSchema;
      const fields = extractFieldsFromDrizzleTable(emptyTable);
      expect(fields).toEqual([]);
    });

    it('should handle malformed column data', () => {
      const malformedTable = {
        _: {
          columns: {
            bad_column: {}, // No config - will get default 'unknown' type
            another_bad: null, // Null column - will be skipped
          },
        },
      } as unknown as DrizzleTableSchema;

      const fields = extractFieldsFromDrizzleTable(malformedTable);
      expect(fields).toHaveLength(1); // One field with unknown type
      expect(fields[0].name).toBe('badColumn');
      expect(fields[0].type).toBe(String); // Unknown types default to String
    });
  });

  describe('generateDtoFromDrizzleTable', () => {
    it('should generate a complete DTO configuration', () => {
      const dtoConfig = generateDtoFromDrizzleTable(mockUserTable, 'UserDto', {
        description: 'User data transfer object',
        excludeFields: ['created_at', 'deleted_at'],
      });

      expect(dtoConfig.className).toBe('UserDto');
      expect(dtoConfig.description).toBe('User data transfer object');
      expect(dtoConfig.fields).toHaveLength(5);
    });

    it('should apply all options correctly', () => {
      const dtoConfig = generateDtoFromDrizzleTable(mockUserTable, 'TestDto', {
        excludeFields: ['email', 'is_active'],
        useCamelCase: false,
      });

      expect(dtoConfig.fields.find(f => f.name === 'email')).toBeUndefined();
      expect(dtoConfig.fields.find(f => f.name === 'is_active')).toBeUndefined();
      expect(dtoConfig.fields.find(f => f.name === 'first_name')).toBeDefined();
    });

    it('should use default exclude fields', () => {
      const dtoConfig = generateDtoFromDrizzleTable(mockUserTable, 'UserDto');

      // Default excludes: createdAt, modifiedAt, deletedAt
      expect(dtoConfig.fields.find(f => f.name === 'createdAt')).toBeUndefined();
      expect(dtoConfig.fields.find(f => f.name === 'deletedAt')).toBeUndefined();
    });
  });

  describe('Column type mapping', () => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const createMockColumn = (dataType: string, options: Partial<any> = {}) => ({
      config: {
        dataType,
        notNull: true,
        ...options,
      },
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const testTypeMapping = (dataType: string, expectedType: any) => {
      const table = {
        _: {
          columns: {
            test_field: createMockColumn(dataType),
          },
        },
      } as unknown as DrizzleTableSchema;

      const fields = extractFieldsFromDrizzleTable(table);
      expect(fields[0]?.type).toBe(expectedType);
    };

    it('should map string types correctly', () => {
      testTypeMapping('uuid', String);
      testTypeMapping('varchar', String);
      testTypeMapping('text', String);
      testTypeMapping('char', String);
    });

    it('should map numeric types correctly', () => {
      testTypeMapping('integer', Number);
      testTypeMapping('int', Number);
      testTypeMapping('bigint', Number);
      testTypeMapping('smallint', Number);
      testTypeMapping('real', Number);
      testTypeMapping('double precision', Number);
    });

    it('should map decimal/numeric to String', () => {
      testTypeMapping('decimal', String);
      testTypeMapping('numeric', String);
    });

    it('should map boolean types correctly', () => {
      testTypeMapping('boolean', Boolean);
      testTypeMapping('bool', Boolean);
    });

    it('should map date/time types correctly', () => {
      testTypeMapping('timestamp', Date);
      testTypeMapping('timestamptz', Date);
      testTypeMapping('timestamp with time zone', Date);
      testTypeMapping('date', Date);
      testTypeMapping('time', String);
      testTypeMapping('timetz', String);
    });

    it('should map JSON types correctly', () => {
      testTypeMapping('json', Object);
      testTypeMapping('jsonb', Object);
    });

    it('should default unknown types to String', () => {
      testTypeMapping('unknown_type', String);
      testTypeMapping('custom_type', String);
    });
  });
});
