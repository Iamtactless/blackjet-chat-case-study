import { createDrizzleConfig } from './create-config';
import { env } from './env';

/**
 * Payment database Drizzle configuration
 */
export const paymentDrizzleConfig = createDrizzleConfig({
  dbUrl: env.PAYMENT_DATABASE_URL,
  schemaPath: './src/schemas/payment/*.ts',
  outDir: './src/migrations/payment',
  migrationsFolder: './src/migrations/payment',
});

export default paymentDrizzleConfig;
