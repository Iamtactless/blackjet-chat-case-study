import {
  DB_TO_TS_TYPE_MAP,
  DtoClassConfig,
  DtoFieldConfig,
  DtoFieldHelpers,
  generateApiPropertyOptions,
  generateDtoClassCode,
} from '../dto-generator.helper';

describe('DTO Generator Helper', () => {
  describe('generateApiPropertyOptions', () => {
    it('should generate basic options for a string field', () => {
      const field: DtoFieldConfig = {
        name: 'username',
        type: String,
        description: 'User username',
      };

      const options = generateApiPropertyOptions(field);

      expect(options).toEqual({
        description: 'User username',
        required: true,
        nullable: false,
        type: String,
      });
    });

    it('should handle nullable fields', () => {
      const field: DtoFieldConfig = {
        name: 'deletedAt',
        type: Date,
        nullable: true,
      };

      const options = generateApiPropertyOptions(field);

      expect(options).toEqual({
        description: 'deletedAt field',
        required: false,
        nullable: true,
        type: Date,
      });
    });

    it('should handle array fields', () => {
      const field: DtoFieldConfig = {
        name: 'tags',
        type: String,
        isArray: true,
        description: 'List of tags',
      };

      const options = generateApiPropertyOptions(field);

      expect(options).toEqual({
        description: 'List of tags',
        required: true,
        nullable: false,
        isArray: true,
        type: String,
      });
    });

    it('should include example when provided', () => {
      const field: DtoFieldConfig = {
        name: 'email',
        type: String,
        example: 'user@example.com',
      };

      const options = generateApiPropertyOptions(field);

      expect(options.example).toBe('user@example.com');
    });
  });

  describe('DtoFieldHelpers', () => {
    it('should create ID field config', () => {
      const field = DtoFieldHelpers.id('userId', 'The user ID');

      expect(field).toEqual({
        name: 'userId',
        type: String,
        description: 'The user ID',
        example: expect.stringMatching(/^[0-9a-f-]{36}$/),
      });
    });

    it('should create timestamp field config', () => {
      const field = DtoFieldHelpers.timestamp('createdAt', 'Creation date');

      expect(field).toEqual({
        name: 'createdAt',
        type: Date,
        description: 'Creation date',
        example: expect.any(String),
      });
    });

    it('should create decimal field config', () => {
      const field = DtoFieldHelpers.decimal('price', 'Product price');

      expect(field).toEqual({
        name: 'price',
        type: String,
        description: 'Product price',
        example: '99.99',
      });
    });

    it('should create boolean field config', () => {
      const field = DtoFieldHelpers.boolean('isActive', 'Active status');

      expect(field).toEqual({
        name: 'isActive',
        type: Boolean,
        description: 'Active status',
        example: false,
      });
    });

    it('should create array field config', () => {
      const field = DtoFieldHelpers.array('items', String, 'List of items');

      expect(field).toEqual({
        name: 'items',
        type: String,
        isArray: true,
        description: 'List of items',
      });
    });
  });

  describe('generateDtoClassCode', () => {
    it('should generate valid TypeScript code for a simple DTO', () => {
      const config: DtoClassConfig = {
        className: 'UserDto',
        description: 'User data transfer object',
        fields: [
          DtoFieldHelpers.id('id'),
          DtoFieldHelpers.string('name', 'User name'),
          DtoFieldHelpers.string('email', 'User email', 'user@example.com'),
          DtoFieldHelpers.timestamp('createdAt'),
        ],
      };

      const code = generateDtoClassCode(config);

      expect(code).toContain("import { ApiProperty } from '@nestjs/swagger';");
      expect(code).toContain('export class UserDto {');
      expect(code).toContain('* User data transfer object');
      expect(code).toContain('@ApiProperty(');
      expect(code).toContain('id!: string;');
      expect(code).toContain('name!: string;');
      expect(code).toContain('email!: string;');
      expect(code).toContain('createdAt!: Date;');
    });

    it('should handle nullable fields correctly', () => {
      const config: DtoClassConfig = {
        className: 'TestDto',
        fields: [
          {
            ...DtoFieldHelpers.timestamp('deletedAt'),
            nullable: true,
          },
        ],
      };

      const code = generateDtoClassCode(config);

      expect(code).toContain('deletedAt?: Date | null;');
      expect(code).toContain('"nullable": true');
      expect(code).toContain('"required": false');
    });

    it('should handle array fields correctly', () => {
      const config: DtoClassConfig = {
        className: 'TestDto',
        fields: [DtoFieldHelpers.array('tags', String, 'List of tags')],
      };

      const code = generateDtoClassCode(config);

      expect(code).toContain('tags!: string[];');
      expect(code).toContain('"isArray": true');
    });

    it('should generate proper type references', () => {
      const config: DtoClassConfig = {
        className: 'TestDto',
        fields: [
          { name: 'strField', type: String },
          { name: 'numField', type: Number },
          { name: 'boolField', type: Boolean },
          { name: 'dateField', type: Date },
          { name: 'objField', type: Object },
        ],
      };

      const code = generateDtoClassCode(config);

      expect(code).toContain('strField!: string;');
      expect(code).toContain('numField!: number;');
      expect(code).toContain('boolField!: boolean;');
      expect(code).toContain('dateField!: Date;');
      expect(code).toContain('objField!: object;');
      expect(code).toContain('"type": String');
      expect(code).toContain('"type": Number');
      expect(code).toContain('"type": Boolean');
      expect(code).toContain('"type": Date');
      expect(code).toContain('"type": Object');
    });
  });

  describe('DB_TO_TS_TYPE_MAP', () => {
    it('should map string database types correctly', () => {
      expect(DB_TO_TS_TYPE_MAP.text).toBe(String);
      expect(DB_TO_TS_TYPE_MAP.varchar).toBe(String);
      expect(DB_TO_TS_TYPE_MAP.uuid).toBe(String);
    });

    it('should map numeric database types correctly', () => {
      expect(DB_TO_TS_TYPE_MAP.integer).toBe(Number);
      expect(DB_TO_TS_TYPE_MAP.bigint).toBe(Number);
      expect(DB_TO_TS_TYPE_MAP.decimal).toBe(String); // String for precision
      expect(DB_TO_TS_TYPE_MAP.numeric).toBe(String); // String for precision
    });

    it('should map date database types correctly', () => {
      expect(DB_TO_TS_TYPE_MAP.timestamp).toBe(Date);
      expect(DB_TO_TS_TYPE_MAP.timestamptz).toBe(Date);
      expect(DB_TO_TS_TYPE_MAP.date).toBe(Date);
    });

    it('should map boolean database types correctly', () => {
      expect(DB_TO_TS_TYPE_MAP.boolean).toBe(Boolean);
      expect(DB_TO_TS_TYPE_MAP.bool).toBe(Boolean);
    });
  });
});
