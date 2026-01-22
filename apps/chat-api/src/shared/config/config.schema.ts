import { z } from 'zod';

import { SCHEDULER_DEFAULT_TIMES } from '~/modules/chat/domain/constants/scheduler.constants';

/**
 * Construct database URL from components
 */
function constructDatabaseUrl(components: {
  user: string;
  pass: string;
  dns: string;
  port: string;
  db: string;
  connParam: string;
}): string {
  return `postgresql://${components.user}:${components.pass}@${components.dns}:${components.port}/${components.db}${components.connParam}`;
}

export const rawConfigSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'staging', 'test', 'local'])
    .default('development'),
  CHAT_API_PORT: z.coerce.number().default(3000),
  CHAT_REDOC_PORT: z.coerce.number().default(3001),

  // CORS
  CORS_ENABLED: z.coerce.boolean().default(true),
  CORS_ORIGIN: z.string().default('http://localhost:3000'),

  // Database components (for constructing DATABASE_URL)
  DB_USER: z.string(),
  DB_PASS: z.string(),
  DB_INTERNAL_DNS: z.string(),
  DB_PORT: z.string(),
  DB_DB: z.string(),
  DB_CONN_PARAM: z.string(),
  DATABASE_SSL: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),

  // Payment Database components (for constructing PAYMENT_DATABASE_URL)
  PDB_USER: z.string(),
  PDB_PASS: z.string(),
  PDB_INTERNAL_DNS: z.string(),
  PDB_PORT: z.string(),
  PDB_DB: z.string(),
  PDB_CONN_PARAM: z.string(),
  PAYMENT_DATABASE_SSL: z
    .enum(['true', 'false'])
    .optional()
    .transform((val) => val === 'true'),

  // JWT
  ADMIN_JWT_SECRET: z
    .string()
    .min(1, { message: 'ADMIN_JWT_SECRET is required' }),
  ADMIN_JWT_EXPIRATION: z.string().default('8h'),
  USER_JWT_SECRET: z
    .string()
    .min(1, { message: 'USER_JWT_SECRET is required' }),
  USER_JWT_EXPIRATION: z.string().default('30d'),

  // App
  APP_NAME: z.string().default('chat-api'),
  APP_VERSION: z.string().default('1.0.0'),

  // Redoc/Swagger
  REDOC_ENABLED: z.string().default('false'),
  REDOC_PORT: z.coerce.number().default(3001),

  // Redis
  REDIS_HOST: z.string().default('localhost'),
  REDIS_PORT: z.coerce.number().default(6379),
  REDIS_PASSWORD: z.string().optional(),
  REDIS_CHAT_DB: z.coerce.number().default(0),
  REDIS_TLS_ENABLED: z.string().default('true'),
  REDIS_TLS_REJECT_UNAUTHORIZED: z.string().default('false'),
  REDIS_TLS_SERVERNAME: z.string().optional(),

  // Socket.IO Configuration
  SOCKET_IO_PATH: z.string().default('/socket.io'),

  // Session Configuration
  SESSION_IDLE_TIMEOUT_MINUTES: z.coerce.number().default(5),

  // S3 Configuration
  AWS_S3_CHAT_MEDIA_BUCKET: z
    .string()
    .optional()
    .default('bkjt-test-s-user-chat-media'),
  S3_REGION: z.string().optional().default('ap-southeast-2'),
  S3_ENDPOINT: z.string().optional(),

  // File upload limits
  FILE_UPLOAD_MAX_SIZE_MB: z.coerce.number().default(25),

  // Firebase Push Notification Configuration
  ENABLE_PUSH_NOTIFICATIONS: z
    .enum(['true', 'false'])
    .optional()
    .default('false')
    .transform((val) => val === 'true'),
  FIREBASE_PROJECT_ID: z.string(),
  FIREBASE_PRIVATE_KEY: z.string(),
  FIREBASE_CLIENT_EMAIL: z.string().email(),

  // Sentry
  CHAT_SENTRY_DSN: z.string().url(),

  // Cron jobs
  ENABLE_AUTO_END_INACTIVE_SESSIONS_CRON: z
    .enum(['true', 'false'])
    .optional()
    .default('true')
    .transform((val) => val === 'true'),
  AUTO_END_INACTIVE_SESSIONS_CRON_SCHEDULE: z
    .string()
    .default(SCHEDULER_DEFAULT_TIMES.AUTO_END_INACTIVE_SESSIONS), // Every day at 1 AM
});

/**
 * Transformed config schema that includes constructed database URLs and fallback URLs
 */
export const configSchema = rawConfigSchema.transform((raw) => {
  // Primary URLs using internal DNS
  const databaseUrl = constructDatabaseUrl({
    user: raw.DB_USER,
    pass: raw.DB_PASS,
    dns: raw.DB_INTERNAL_DNS,
    port: raw.DB_PORT,
    db: raw.DB_DB,
    connParam: raw.DB_CONN_PARAM,
  });

  const paymentDatabaseUrl = constructDatabaseUrl({
    user: raw.PDB_USER,
    pass: raw.PDB_PASS,
    dns: raw.PDB_INTERNAL_DNS,
    port: raw.PDB_PORT,
    db: raw.PDB_DB,
    connParam: raw.PDB_CONN_PARAM,
  });

  return {
    ...raw,
    DATABASE_URL: databaseUrl,
    PAYMENT_DATABASE_URL: paymentDatabaseUrl,
    PORT: raw.CHAT_API_PORT,
    REDOC_PORT: raw.CHAT_REDOC_PORT,
    REDIS_DB: raw.REDIS_CHAT_DB,
    SENTRY_DSN: raw.CHAT_SENTRY_DSN,
  };
});

export type AppConfig = z.infer<typeof configSchema>;
