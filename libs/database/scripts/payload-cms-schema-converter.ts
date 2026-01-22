#!/usr/bin/env node

import * as fs from 'fs';
import * as path from 'path';

import * as dotenv from 'dotenv';
import { sql } from 'drizzle-orm';

import { createDatabaseClient, ExternalDatabaseConfigs } from '../src';

// Load environment variables from project root
dotenv.config({ path: path.join(__dirname, '../.env') });

// Add index signature for Drizzle ORM compatibility
interface ColumnInfo extends Record<string, unknown> {
  column: string;
  data_type: string;
  is_nullable: 'YES' | 'NO';
  default: string | null;
  udt_name?: string;
}

interface TableInfo extends Record<string, unknown> {
  schema: string;
  name: string;
  type: string;
}

interface IndexInfo extends Record<string, unknown> {
  name: string;
  definition: string;
}

interface ForeignKeyInfo extends Record<string, unknown> {
  table_name: string;
  column_name: string;
  foreign_table_name: string;
  foreign_column_name: string;
  delete_rule: string;
}

interface EnumInfo extends Record<string, unknown> {
  typname: string;
  enumlabel: string;
}

// Summary tracking interfaces
interface ConversionMetrics {
  startTime: number;
  endTime?: number;
  totalTables: number;
  tablesProcessed: number;
  tablesSkipped: number;
  totalColumns: number;
  foreignKeysFound: number;
  indexesPreserved: number;
  enumsDiscovered: number;
  filesGenerated: number;
  warnings: string[];
  errors: string[];
}

interface GeneratedFile {
  fileName: string;
  tableName: string;
  columnCount: number;
  indexCount: number;
  hasRelations: boolean;
  hasEnums: boolean;
  status: 'generated' | 'skipped' | 'error';
  reason?: string;
}

interface RelationshipSummary {
  sourceTable: string;
  targetTable: string;
  relationshipType: 'one-to-one' | 'one-to-many' | 'many-to-one';
  foreignKey: string;
  cascadeRule?: string;
}

interface EnumSummary {
  enumName: string;
  enumType: string;
  values: string[];
  usedInTables: Set<string>;
}

interface ConversionSummary {
  metrics: ConversionMetrics;
  generatedFiles: GeneratedFile[];
  relationships: RelationshipSummary[];
  enums: Map<string, EnumSummary>;
}

class PayloadCmsSchemaConverter {
  private db: ReturnType<typeof createDatabaseClient>;
  private outputDir: string;
  private enumsMap: Map<string, string[]> = new Map();
  private foreignKeys: Map<string, ForeignKeyInfo[]> = new Map();
  private conversionSummary: ConversionSummary = {
    metrics: {
      startTime: 0,
      totalTables: 0,
      tablesProcessed: 0,
      tablesSkipped: 0,
      totalColumns: 0,
      foreignKeysFound: 0,
      indexesPreserved: 0,
      enumsDiscovered: 0,
      filesGenerated: 0,
      warnings: [],
      errors: [],
    },
    generatedFiles: [],
    relationships: [],
    enums: new Map(),
  };

  constructor() {
    // Validate required environment variables
    if (!process.env.DATABASE_URL) {
      throw new Error('DATABASE_URL environment variable is required');
    }
    if (!process.env.PAYMENT_DATABASE_URL) {
      throw new Error('PAYMENT_DATABASE_URL environment variable is required');
    }

    const databaseConfigs: ExternalDatabaseConfigs = {
      main: {
        url: process.env.DATABASE_URL,
        ssl: process.env.DATABASE_SSL === 'true',
      },
      payment: {
        url: process.env.PAYMENT_DATABASE_URL,
        ssl: process.env.PAYMENT_DATABASE_SSL === 'true',
      },
    };

    this.db = createDatabaseClient(databaseConfigs);
    this.outputDir = path.join(__dirname, '../src/schemas/cms');
  }

  private toCamelCase(str: string): string {
    return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase());
  }

  private toPascalCase(str: string): string {
    const camel = this.toCamelCase(str);
    return camel.charAt(0).toUpperCase() + camel.slice(1);
  }

  private toKebabCase(str: string): string {
    return str.replace(/_/g, '-');
  }

  private mapDataType(column: ColumnInfo): string {
    const { data_type, column: colName, is_nullable } = column;
    let drizzleType = '';

    switch (data_type) {
      case 'uuid':
        drizzleType = `uuid('${colName}')`;
        break;
      case 'character varying':
      case 'text':
        drizzleType = `varchar('${colName}')`;
        break;
      case 'boolean':
        drizzleType = `boolean('${colName}')`;
        break;
      case 'integer':
        drizzleType = `integer('${colName}')`;
        break;
      case 'numeric':
        drizzleType = `numeric('${colName}')`;
        break;
      case 'real':
        drizzleType = `real('${colName}')`;
        break;
      case 'timestamp with time zone':
        drizzleType = `timestamp('${colName}', { withTimezone: true })`;
        break;
      case 'timestamp without time zone':
        drizzleType = `timestamp('${colName}')`;
        break;
      case 'USER-DEFINED':
        // Handle enum types
        if (column.udt_name) {
          const enumName = this.getEnumVariableName(column.udt_name);
          drizzleType = `${enumName}('${colName}')`;
        } else {
          drizzleType = `varchar('${colName}')`; // Fallback
        }
        break;
      default:
        drizzleType = `varchar('${colName}')`; // Fallback
    }

    // Add modifiers
    if (colName === 'id' && data_type === 'uuid') {
      drizzleType += '.primaryKey()';
      if (column.default === 'gen_random_uuid()') {
        drizzleType += '.default(sql`gen_random_uuid()`)';
      }
    } else {
      if (is_nullable === 'NO' && colName !== 'id') {
        drizzleType += '.notNull()';
      }

      // Handle defaults
      if (column.default) {
        if (column.default === 'now()' || column.default === 'CURRENT_TIMESTAMP') {
          drizzleType += '.defaultNow()';
        } else if (column.default === 'true' || column.default === 'false') {
          drizzleType += `.default(${column.default})`;
        } else if (column.default.startsWith('nextval(')) {
          // Handle sequence defaults for auto-incrementing integer columns
          const seqMatch = column.default.match(/nextval\('([^']+)'/);
          if (seqMatch) {
            const seqName = seqMatch[1];
            drizzleType += `.default(sql\`nextval('${seqName}'::regclass)\`)`;
          }
        } else if (column.default.includes('::')) {
          // Handle enum defaults or casted values
          const value = column.default.split('::')[0].replace(/'/g, '');
          if (data_type === 'USER-DEFINED') {
            drizzleType += `.default('${value}')`;
          } else if (column.default.includes("'")) {
            drizzleType += `.default('${value}')`;
          } else if (!isNaN(Number(value))) {
            drizzleType += `.default(${value})`;
          }
        } else if (column.default.startsWith("'") && column.default.endsWith("'")) {
          const value = column.default.slice(1, -1);
          drizzleType += `.default('${value}')`;
        } else if (!isNaN(Number(column.default))) {
          drizzleType += `.default(${column.default})`;
        }
      }
    }

    // Add foreign key references
    const fks = this.foreignKeys.get(colName) || [];
    const relevantFk = fks.find(fk => fk.column_name === colName);
    if (relevantFk && colName !== 'id') {
      const refTable = this.toCamelCase(relevantFk.foreign_table_name);
      const refColumn = this.toCamelCase(relevantFk.foreign_column_name);
      drizzleType += `\n      .references(() => ${refTable}.${refColumn}${
        relevantFk.delete_rule === 'CASCADE' ? ", { onDelete: 'cascade' }" : ''
      })`;
    }

    return drizzleType;
  }

  private getEnumVariableName(enumType: string): string {
    const cleanedName = enumType.replace(/^enum_/, '').replace(/_/g, '_');
    // const _parts = cleanedName.split('_');

    // Special handling for known enums
    if (enumType === 'enum_homecards_order_shown') {
      return 'orderShownEnum';
    } else if (enumType === 'enum_homecard_survey_survey_type') {
      return 'surveyTypeEnum';
    } else if (enumType === 'enum_homecard_survey_submit_button_style') {
      return 'buttonStyleEnum';
    }

    return this.toCamelCase(cleanedName) + 'Enum';
  }

  private generateTableSchema(
    tableName: string,
    columns: ColumnInfo[],
    indexes: IndexInfo[],
  ): string {
    // Add 'payload' prefix unless table already starts with 'payload_'
    const camelTableName = tableName.startsWith('payload_')
      ? this.toCamelCase(tableName)
      : 'payload' + this.toPascalCase(tableName);
    // const pascalTableName = this.toPascalCase(tableName);

    // Generate column definitions
    const columnDefs = columns
      .map(col => {
        // Special handling for Payload CMS internal fields
        let camelColName: string;
        if (col.column === '_order') {
          camelColName = 'order';
        } else if (col.column === '_parent_id') {
          camelColName = 'parentId';
        } else {
          camelColName = this.toCamelCase(col.column);
        }
        const drizzleType = this.mapDataType(col);
        return `    ${camelColName}: ${drizzleType},`;
      })
      .join('\n');

    // Generate index definitions
    const indexDefs = indexes
      .filter(idx => !idx.name.endsWith('_pkey')) // Skip primary key indexes
      .map(idx => {
        const match = idx.definition.match(/ON\s+\S+\.(\S+)\s+USING\s+\S+\s+\(([^)]+)\)/);
        if (match) {
          const columns = match[2].split(',').map(c => {
            const colName = c.trim().replace(/"/g, '');
            // Special handling for Payload CMS internal fields
            let camelColName: string;
            if (colName === '_order') {
              camelColName = 'order';
            } else if (colName === '_parent_id') {
              camelColName = 'parentId';
            } else {
              camelColName = this.toCamelCase(colName);
            }
            return `table.${camelColName}`;
          });
          const indexType = idx.definition.includes('UNIQUE') ? 'uniqueIndex' : 'index';
          return `    ${indexType}('${idx.name}').on(${columns.join(', ')})`;
        }
        return null;
      })
      .filter(Boolean);

    const indexSection =
      indexDefs.length > 0 ? `,\n  (table) => [\n${indexDefs.join(',\n')},\n  ]` : '';

    return `export const ${camelTableName} = payloadCmsSchema.table(
  '${tableName}',
  {
${columnDefs}
  }${indexSection}
);`;
  }

  private generateRelations(tableName: string): string | null {
    // Add 'payload' prefix unless table already starts with 'payload_'
    const camelTableName = tableName.startsWith('payload_')
      ? this.toCamelCase(tableName)
      : 'payload' + this.toPascalCase(tableName);
    const relations: string[] = [];

    // Check for foreign keys
    const tableFK = Array.from(this.foreignKeys.entries())
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      .filter(([_, fks]) => fks.some(fk => fk.table_name === tableName))
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      .flatMap(([_, fks]) => fks.filter(fk => fk.table_name === tableName));

    // Check for reverse relations (tables that reference this table)
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    const reverseFK = Array.from(this.foreignKeys.entries()).flatMap(([_, fks]) =>
      fks.filter(fk => fk.foreign_table_name === tableName),
    );

    if (tableFK.length === 0 && reverseFK.length === 0) {
      return null;
    }

    // Add one-to-one/many-to-one relations
    for (const fk of tableFK) {
      if (fk.column_name === '_parent_id') {
        const refTable = fk.foreign_table_name.startsWith('payload_')
          ? this.toCamelCase(fk.foreign_table_name)
          : 'payload' + this.toPascalCase(fk.foreign_table_name);
        relations.push(`  parent: one(${refTable}, {
    fields: [${camelTableName}.parentId],
    references: [${refTable}.id],
  })`);
      } else if (fk.column_name !== 'id') {
        const refTable = fk.foreign_table_name.startsWith('payload_')
          ? this.toCamelCase(fk.foreign_table_name)
          : 'payload' + this.toPascalCase(fk.foreign_table_name);
        const fieldName = this.toCamelCase(fk.column_name.replace(/_id$/, ''));
        relations.push(`  ${fieldName}: one(${refTable}, {
    fields: [${camelTableName}.${this.toCamelCase(fk.column_name)}],
    references: [${refTable}.id],
  })`);
      }
    }

    // Add one-to-many relations
    for (const fk of reverseFK) {
      const childTable = fk.table_name.startsWith('payload_')
        ? this.toCamelCase(fk.table_name)
        : 'payload' + this.toPascalCase(fk.table_name);
      const relationName = childTable.endsWith('s') ? childTable : childTable + 's';
      relations.push(`  ${relationName}: many(${childTable})`);
    }

    if (relations.length === 0) {
      return null;
    }

    return `export const ${camelTableName}Relations = relations(${camelTableName}, ({ one, many }) => ({
${relations.join(',\n')},
}));`;
  }

  private generateSchemaFile(
    tableName: string,
    columns: ColumnInfo[],
    indexes: IndexInfo[],
  ): string {
    const hasEnums = columns.some(col => col.data_type === 'USER-DEFINED');
    const needsSql = columns.some(col => col.default === 'gen_random_uuid()');

    // Determine required imports
    const imports = new Set<string>();
    if (this.hasRelations(tableName)) imports.add('relations');
    // Check if we need sql import for defaults or sequences
    const needsSqlForDefaults = columns.some(
      col =>
        col.default === 'gen_random_uuid()' || (col.default && col.default.startsWith('nextval(')),
    );
    if (needsSql || needsSqlForDefaults) imports.add('sql');

    // Drizzle type imports
    const typeImports = new Set<string>();
    columns.forEach(col => {
      switch (col.data_type) {
        case 'uuid':
          typeImports.add('uuid');
          break;
        case 'character varying':
        case 'text':
          typeImports.add('varchar');
          break;
        case 'boolean':
          typeImports.add('boolean');
          break;
        case 'integer':
          typeImports.add('integer');
          break;
        case 'numeric':
          typeImports.add('numeric');
          break;
        case 'real':
          typeImports.add('real');
          break;
        case 'timestamp with time zone':
        case 'timestamp without time zone':
          typeImports.add('timestamp');
          break;
      }
    });

    if (indexes.some(idx => !idx.name.endsWith('_pkey'))) {
      typeImports.add('index');
    }
    if (indexes.some(idx => idx.definition.includes('UNIQUE') && !idx.name.endsWith('_pkey'))) {
      typeImports.add('uniqueIndex');
    }
    if (hasEnums) {
      typeImports.add('pgEnum');
    }

    // Build file content
    let content = '';

    // Add imports
    if (imports.size > 0) {
      content += `import { ${Array.from(imports).join(', ')} } from 'drizzle-orm';\n`;
    }
    content += `import {\n  ${Array.from(typeImports)
      .sort()
      .join(',\n  ')},\n} from 'drizzle-orm/pg-core';\n`;
    content += `import { createInsertSchema, createSelectSchema } from 'drizzle-zod';\n\n`;
    content += `import { payloadCmsSchema } from './_schema';\n`;

    // Add import for referenced tables
    const referencedTables = this.getReferencedTables(tableName);
    if (referencedTables.length > 0) {
      for (const refTable of referencedTables) {
        if (refTable !== tableName) {
          const fileName = this.toKebabCase(refTable);
          const importName = refTable.startsWith('payload_')
            ? this.toCamelCase(refTable)
            : 'payload' + this.toPascalCase(refTable);
          content += `import { ${importName} } from './${fileName}.schema';\n`;
        }
      }
    }
    content += '\n';

    // Add enum definitions if needed
    if (hasEnums) {
      const tableEnums = columns
        .filter(col => col.data_type === 'USER-DEFINED')
        .map(col => col.udt_name)
        .filter((v, i, a) => a.indexOf(v) === i); // unique

      for (const enumType of tableEnums) {
        if (enumType && this.enumsMap.has(enumType)) {
          const enumName = this.getEnumVariableName(enumType);
          const cleanTypename = enumType.replace(/^enum_/, '');
          const labels = this.enumsMap.get(enumType)!;
          const labelsStr = labels.map(l => `'${l}'`).join(', ');
          content += `export const ${enumName} = pgEnum('${cleanTypename}', [${labelsStr}]);\n\n`;
        }
      }
    }

    // Add table definition
    content += this.generateTableSchema(tableName, columns, indexes);
    content += '\n\n';

    // Add relations if any
    const relations = this.generateRelations(tableName);
    if (relations) {
      content += relations;
      content += '\n\n';
    }

    // Add schema exports
    const camelTableName = tableName.startsWith('payload_')
      ? this.toCamelCase(tableName)
      : 'payload' + this.toPascalCase(tableName);
    const pascalTableName = tableName.startsWith('payload_')
      ? this.toPascalCase(tableName)
      : 'Payload' + this.toPascalCase(tableName);
    content += `export const insert${pascalTableName}Schema = createInsertSchema(${camelTableName});\n`;
    content += `export const select${pascalTableName}Schema = createSelectSchema(${camelTableName});\n\n`;
    content += `export type ${pascalTableName} = typeof ${camelTableName}.$inferSelect;\n`;
    content += `export type New${pascalTableName} = typeof ${camelTableName}.$inferInsert;\n`;

    return content;
  }

  private hasRelations(tableName: string): boolean {
    const hasFK = Array.from(this.foreignKeys.values()).some(fks =>
      fks.some(fk => fk.table_name === tableName || fk.foreign_table_name === tableName),
    );
    return hasFK;
  }

  private getReferencedTables(tableName: string): string[] {
    const refs = new Set<string>();

    this.foreignKeys.forEach(fks => {
      fks.forEach(fk => {
        if (fk.table_name === tableName) {
          refs.add(fk.foreign_table_name);
        }
        if (fk.foreign_table_name === tableName) {
          refs.add(fk.table_name);
        }
      });
    });

    return Array.from(refs);
  }

  async loadEnums(): Promise<void> {
    const result = await this.db.main.getDb().execute<EnumInfo>(sql`
      SELECT t.typname, e.enumlabel 
      FROM pg_type t
      JOIN pg_enum e ON t.oid = e.enumtypid
      JOIN pg_namespace n ON t.typnamespace = n.oid
      WHERE n.nspname = 'payload_cms'
      ORDER BY t.typname, e.enumsortorder
    `);

    const rows = result.rows as EnumInfo[];
    for (const row of rows) {
      const typeName = row.typname as string;
      const enumLabel = row.enumlabel as string;

      if (!this.enumsMap.has(typeName)) {
        this.enumsMap.set(typeName, []);

        // Track in summary
        const enumName = this.getEnumVariableName(typeName);
        this.conversionSummary.enums.set(typeName, {
          enumName,
          enumType: typeName,
          values: [],
          usedInTables: new Set(),
        });
      }

      this.enumsMap.get(typeName)!.push(enumLabel);
      this.conversionSummary.enums.get(typeName)!.values.push(enumLabel);
    }

    this.conversionSummary.metrics.enumsDiscovered = this.enumsMap.size;
  }

  async loadForeignKeys(): Promise<void> {
    const result = await this.db.main.getDb().execute<ForeignKeyInfo>(sql`
      SELECT 
        tc.table_name,
        kcu.column_name,
        ccu.table_name AS foreign_table_name,
        ccu.column_name AS foreign_column_name,
        rc.delete_rule
      FROM information_schema.table_constraints AS tc 
      JOIN information_schema.key_column_usage AS kcu 
        ON tc.constraint_name = kcu.constraint_name 
        AND tc.table_schema = kcu.table_schema
      JOIN information_schema.constraint_column_usage AS ccu 
        ON ccu.constraint_name = tc.constraint_name 
        AND ccu.table_schema = tc.table_schema
      JOIN information_schema.referential_constraints rc
        ON rc.constraint_name = tc.constraint_name
        AND rc.constraint_schema = tc.table_schema
      WHERE tc.constraint_type = 'FOREIGN KEY' 
        AND tc.table_schema = 'payload_cms'
      ORDER BY tc.table_name, kcu.column_name
    `);

    const rows = result.rows as ForeignKeyInfo[];
    for (const fk of rows) {
      const tableName = fk.table_name as string;
      if (!this.foreignKeys.has(tableName)) {
        this.foreignKeys.set(tableName, []);
      }
      this.foreignKeys.get(tableName)!.push(fk);

      // Track relationships in summary
      const relationshipType = fk.column_name === '_parent_id' ? 'many-to-one' : 'many-to-one';
      this.conversionSummary.relationships.push({
        sourceTable: fk.table_name as string,
        targetTable: fk.foreign_table_name as string,
        relationshipType,
        foreignKey: fk.column_name as string,
        cascadeRule: fk.delete_rule as string,
      });
    }

    this.conversionSummary.metrics.foreignKeysFound = rows.length;
  }

  async getTables(): Promise<TableInfo[]> {
    const result = await this.db.main.getDb().execute<TableInfo>(sql`
      SELECT 
        table_schema as schema,
        table_name as name,
        table_type as type
      FROM information_schema.tables
      WHERE table_schema = 'payload_cms'
      ORDER BY table_name
    `);

    return result.rows as TableInfo[];
  }

  async getTableColumns(tableName: string): Promise<ColumnInfo[]> {
    const result = await this.db.main.getDb().execute<ColumnInfo>(sql`
      SELECT 
        column_name as column,
        data_type,
        is_nullable,
        column_default as default,
        udt_name
      FROM information_schema.columns
      WHERE table_schema = 'payload_cms' AND table_name = ${tableName}
      ORDER BY ordinal_position
    `);

    return result.rows as ColumnInfo[];
  }

  async getTableIndexes(tableName: string): Promise<IndexInfo[]> {
    const result = await this.db.main.getDb().execute<IndexInfo>(sql`
      SELECT 
        indexname as name,
        indexdef as definition
      FROM pg_indexes
      WHERE schemaname = 'payload_cms' AND tablename = ${tableName}
    `);

    return result.rows as IndexInfo[];
  }

  async convert(): Promise<void> {
    console.log('🚀 Starting Payload CMS schema conversion...\n');

    // Initialize metrics
    this.conversionSummary.metrics.startTime = Date.now();

    try {
      // Ensure output directory exists
      if (!fs.existsSync(this.outputDir)) {
        console.log(`📁 Creating output directory: ${this.outputDir}`);
        fs.mkdirSync(this.outputDir, { recursive: true });
      }

      // Load enums and foreign keys
      console.log('⏳ Loading database metadata...');
      await this.loadEnums();
      await this.loadForeignKeys();
      console.log(`📊 Loaded ${this.enumsMap.size} enum types`);
      console.log(`🔗 Loaded foreign keys for ${this.foreignKeys.size} tables\n`);

      // Get all tables
      const tables = await this.getTables();
      this.conversionSummary.metrics.totalTables = tables.length;
      console.log(`📋 Found ${tables.length} tables in payload_cms schema\n`);

      if (tables.length === 0) {
        throw new Error(
          'No tables found in payload_cms schema. Please check your database connection and schema.',
        );
      }

      // Process each table
      for (const table of tables) {
        try {
          console.log(`📝 Processing ${table.name}...`);

          const columns = await this.getTableColumns(table.name as string);
          const indexes = await this.getTableIndexes(table.name as string);

          // Track columns and indexes
          this.conversionSummary.metrics.totalColumns += columns.length;
          this.conversionSummary.metrics.indexesPreserved += indexes.filter(
            idx => !idx.name.endsWith('_pkey'),
          ).length;

          // Check for enums in columns
          const hasEnums = columns.some(col => col.data_type === 'USER-DEFINED');
          if (hasEnums) {
            columns.forEach(col => {
              if (col.data_type === 'USER-DEFINED' && col.udt_name) {
                const enumSummary = this.conversionSummary.enums.get(col.udt_name as string);
                if (enumSummary) {
                  enumSummary.usedInTables.add(table.name as string);
                }
              }
            });
          }

          const schemaContent = this.generateSchemaFile(table.name as string, columns, indexes);
          const fileName = `${this.toKebabCase(table.name as string)}.schema.ts`;
          const filePath = path.join(this.outputDir, fileName);

          // Check if table has relations
          const hasRelations = this.hasRelations(table.name as string);

          // Track file generation
          const fileInfo: GeneratedFile = {
            fileName,
            tableName: table.name as string,
            columnCount: columns.length,
            indexCount: indexes.filter(idx => !idx.name.endsWith('_pkey')).length,
            hasRelations,
            hasEnums,
            status: 'generated',
          };

          // Generate schema file (overwrite existing files)
          fs.writeFileSync(filePath, schemaContent);
          console.log(`  ✅ Generated ${fileName}`);
          this.conversionSummary.metrics.tablesProcessed++;
          this.conversionSummary.metrics.filesGenerated++;

          this.conversionSummary.generatedFiles.push(fileInfo);
        } catch (tableError) {
          console.error(`  ❌ Error processing table ${table.name}:`, tableError);
          this.conversionSummary.metrics.errors.push(
            `Failed to process table ${table.name}: ${tableError}`,
          );
          this.conversionSummary.generatedFiles.push({
            fileName: `${this.toKebabCase(table.name as string)}.schema.ts`,
            tableName: table.name as string,
            columnCount: 0,
            indexCount: 0,
            hasRelations: false,
            hasEnums: false,
            status: 'error',
            reason: String(tableError),
          });
          throw tableError;
        }
      }

      // Generate index file
      console.log('\n📚 Generating index file...');
      await this.generateIndexFile(tables);
      this.conversionSummary.metrics.filesGenerated++;

      // Mark end time
      this.conversionSummary.metrics.endTime = Date.now();

      // Display summary
      this.displaySummary();

      console.log('✨ Conversion complete!');
    } catch (error) {
      console.error('\n❌ Conversion failed:', error);
      this.conversionSummary.metrics.endTime = Date.now();
      throw error;
    }
  }

  async generateIndexFile(tables: TableInfo[]): Promise<void> {
    const exports = tables
      .map(table => {
        const fileName = this.toKebabCase(table.name);
        return `export * from './${fileName}.schema';`;
      })
      .join('\n');

    const indexPath = path.join(this.outputDir, 'index.ts');
    fs.writeFileSync(indexPath, exports + '\n');
    console.log('  ✅ Generated index.ts');
  }

  private displaySummary(): void {
    const { metrics, generatedFiles, relationships, enums } = this.conversionSummary;
    const processingTime = ((metrics.endTime ?? Date.now()) - metrics.startTime) / 1000;

    // Display header
    console.log('\n╔════════════════════════════════════════════════════════════════╗');
    console.log('║                   PAYLOAD CMS SCHEMA CONVERSION                 ║');
    console.log('║                         SUMMARY REPORT                          ║');
    console.log('╚════════════════════════════════════════════════════════════════╝\n');

    // Display statistics
    console.log('📊 CONVERSION STATISTICS');
    console.log(
      `├─ Tables Processed: ${metrics.tablesProcessed}/${metrics.totalTables}${
        metrics.tablesSkipped > 0 ? ` (${metrics.tablesSkipped} skipped)` : ''
      }`,
    );
    console.log(`├─ Columns Mapped: ${metrics.totalColumns}`);
    console.log(`├─ Foreign Keys: ${metrics.foreignKeysFound}`);
    console.log(`├─ Indexes Preserved: ${metrics.indexesPreserved}`);
    console.log(`├─ Enums Discovered: ${metrics.enumsDiscovered}`);
    console.log(`├─ Files Generated: ${metrics.filesGenerated}`);
    console.log(`└─ Processing Time: ${processingTime.toFixed(2)}s\n`);

    // Display generated files
    if (generatedFiles.length > 0) {
      console.log(`📁 GENERATED FILES (${generatedFiles.length})`);
      const sortedFiles = generatedFiles.sort((a, b) => {
        if (a.status !== b.status) return a.status === 'generated' ? -1 : 1;
        return a.fileName.localeCompare(b.fileName);
      });

      sortedFiles.forEach((file, index) => {
        const isLast = index === sortedFiles.length - 1;
        const prefix = isLast ? '└─' : '├─';
        const icon = file.status === 'generated' ? '✅' : file.status === 'skipped' ? '⏭️' : '❌';

        let details = `${file.columnCount} columns`;
        if (file.indexCount > 0) details += `, ${file.indexCount} indexes`;
        if (file.hasEnums) details += ', enums';
        if (file.hasRelations) details += ', relations';
        if (file.reason) details = file.reason;

        console.log(`${prefix} ${icon} ${file.fileName} (${details})`);
      });
      console.log('');
    }

    // Display relationships
    if (relationships.length > 0) {
      console.log(`🔗 RELATIONSHIPS MAPPED (${relationships.length})`);
      const uniqueRelationships = relationships.slice(0, 10); // Show first 10
      uniqueRelationships.forEach((rel, index) => {
        const isLast = index === Math.min(relationships.length - 1, 9);
        const prefix = isLast && relationships.length <= 10 ? '└─' : '├─';
        const cascade = rel.cascadeRule ? `, ${rel.cascadeRule}` : '';
        console.log(
          `${prefix} ${rel.sourceTable} → ${rel.targetTable} (${rel.relationshipType} via ${rel.foreignKey}${cascade})`,
        );
      });
      if (relationships.length > 10) {
        console.log(`└─ ... and ${relationships.length - 10} more`);
      }
      console.log('');
    }

    // Display enums
    if (enums.size > 0) {
      console.log(`🎯 ENUMS DISCOVERED (${enums.size})`);
      const enumArray = Array.from(enums.values());
      enumArray.forEach((enumInfo, index) => {
        const isLast = index === enumArray.length - 1;
        const prefix = isLast ? '└─' : '├─';
        const valuesStr = enumInfo.values
          .slice(0, 3)
          .map(v => `'${v}'`)
          .join(', ');
        const moreValues =
          enumInfo.values.length > 3 ? `, +${enumInfo.values.length - 3} more` : '';
        const tables =
          enumInfo.usedInTables.size > 0
            ? ` (used in ${Array.from(enumInfo.usedInTables).join(', ')})`
            : '';
        console.log(`${prefix} ${enumInfo.enumName}: [${valuesStr}${moreValues}]${tables}`);
      });
      console.log('');
    }

    // Display warnings
    if (metrics.warnings.length > 0) {
      console.log(`⚠️ WARNINGS & NOTES (${metrics.warnings.length})`);
      metrics.warnings.forEach((warning, index) => {
        const isLast = index === metrics.warnings.length - 1;
        const prefix = isLast ? '└─' : '├─';
        console.log(`${prefix} ${warning}`);
      });
      console.log('');
    }

    // Display next steps
    console.log('✅ NEXT STEPS');
    console.log("├─ 1. Run 'pnpm --filter @blackjet/database check-types' to validate");
    console.log(`├─ 2. Review generated schemas in ${this.outputDir}`);
    console.log("├─ 3. Run 'pnpm --filter @blackjet/database build' to compile");
    console.log('└─ 4. Update your imports to use the new schemas\n');
  }
}

// Run the converter
async function main() {
  try {
    const converter = new PayloadCmsSchemaConverter();
    await converter.convert();
    process.exit(0);
  } catch (error) {
    console.error('❌ Conversion failed:', error);
    process.exit(1);
  }
}

main();
