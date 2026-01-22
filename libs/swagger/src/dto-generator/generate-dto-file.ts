import fs from 'fs';
import path from 'path';

import {
  generateDtoFromDrizzleTable,
  generateDtoClassCode,
  type DrizzleTableSchema,
} from './dto-generator.helper';

export interface GenerateDtoFileOptions {
  /** Drizzle table schema */
  tableSchema: DrizzleTableSchema;
  /** DTO class name */
  className: string;
  /** Output file path */
  outputPath: string;
  /** DTO description */
  description?: string;
  /** Fields to exclude */
  excludeFields?: string[];
  /** Convert snake_case to camelCase */
  useCamelCase?: boolean;
  /** Add file header */
  addHeader?: boolean;
}

/**
 * Generate a DTO file from Drizzle schema
 * This is a convenience function that handles file generation with proper imports
 */
export async function generateDtoFile(options: GenerateDtoFileOptions): Promise<void> {
  const {
    tableSchema,
    className,
    outputPath,
    description,
    excludeFields = ['created_at', 'modified_at', 'deleted_at'],
    useCamelCase = true,
    addHeader = true,
  } = options;

  // Generate DTO configuration
  const dtoConfig = generateDtoFromDrizzleTable(tableSchema, className, {
    description,
    excludeFields,
    useCamelCase,
  });

  // Generate TypeScript code
  let code = generateDtoClassCode(dtoConfig);

  // Replace import to use @blackjet/swagger
  code = code.replace(
    "import { ApiProperty } from '@nestjs/swagger';",
    "import { ApiProperty } from '@blackjet/swagger';",
  );

  // Add header if requested
  if (addHeader) {
    const header = `// This file is auto-generated from Drizzle schema
// Generated at: ${new Date().toISOString()}
// Class: ${className}
// Description: ${description || 'Auto-generated DTO'}

`;
    code = header + code;
  }

  // Ensure output directory exists
  const dir = path.dirname(outputPath);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }

  // Write file
  fs.writeFileSync(outputPath, code);
}

/**
 * Generate multiple DTO files at once
 */
export async function generateDtoFiles(configs: Array<GenerateDtoFileOptions>): Promise<void> {
  for (const config of configs) {
    await generateDtoFile(config);
    console.log(`✅ Generated ${config.className} at ${config.outputPath}`);
  }
}
