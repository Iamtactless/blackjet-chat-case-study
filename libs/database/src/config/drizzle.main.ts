import { createDrizzleConfig } from './create-config';
import { env } from './env';

/**
 * Main database Drizzle configuration
 */
export const mainDrizzleConfig = createDrizzleConfig({
  dbUrl: env.DATABASE_URL,
  schemaPath: ['./src/schemas/main/*.ts', './src/schemas/cms/*.ts'],
  outDir: './src/migrations/main',
  migrationsFolder: './src/migrations/main',
});

export default mainDrizzleConfig;
