import { Config } from 'drizzle-kit';

/**
 * Base Drizzle Kit configuration factory
 */
export function createDrizzleConfig(options: {
  dbUrl: string;
  schemaPath: string | string[];
  outDir: string;
  migrationsFolder?: string;
}): Config {
  const { dbUrl, schemaPath, outDir, migrationsFolder } = options;

  return {
    schema: schemaPath,
    out: outDir,
    dialect: 'postgresql',
    dbCredentials: {
      url: dbUrl,
    },
    ...(migrationsFolder && { migrationsFolder }),
  };
}
