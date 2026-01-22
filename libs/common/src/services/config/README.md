# Config service and module

This module provides a typed config service and module for NestJS applications. It uses Zod for
schema validation and Dotenv for loading environment variables.

## Usage

### In your app module (global config)

```typescript
const appConfigSchema = z.object({
  // Application settings
  NODE_ENV: z.enum(['development', 'production', 'test']).default('development'),
  PORT: z.string().default('3000'),
  HOST: z.string().default('localhost'),

  // Database configuration
  DATABASE_URL: z.string(),
  DATABASE_SSL: z
    .string()
    .transform(val => val === 'true')
    .default('false'),
  PAYMENT_DATABASE_URL: z.string(),
  PAYMENT_DATABASE_SSL: z
    .string()
    .transform(val => val === 'true')
    .default('false'),

  // Authentication
  JWT_SECRET: z.string(),
  JWT_EXPIRES_IN: z.string().default('7d'),

  // AWS
  AWS_REGION: z.string().default('ap-southeast-1'),
  AWS_S3_BUCKET: z.string().optional(),

  // Redis (optional)
  REDIS_HOST: z.string().optional(),
  REDIS_PORT: z.string().optional(),
  REDIS_PASSWORD: z.string().optional(),
});

// Infer the type from the schema
type AppConfig = z.infer<typeof appConfigSchema>;

// In your app.module.ts
@Module({
  imports: [
    ConfigModule.forRoot({
      configSchema: appConfigSchema as z.ZodSchema<AppConfig>,
      envFilePath: '.env',
      alternativeEnvFiles: ['.env.local', '.env.production'],
      requiredVariables: ['DATABASE_URL', 'PAYMENT_DATABASE_URL', 'JWT_SECRET'],
      serviceName: 'AppConfigService',
      isGlobal: true, // Makes the ConfigService available globally
    }),
  ],
})
export class ExampleAppModule {
  constructor(private readonly configService: ConfigService<AppConfig>) {
    // You can now use the typed ConfigService
    const port = this.configService.get('PORT'); // Type-safe!
    const dbUrl = this.configService.get('DATABASE_URL'); // Type-safe!

    console.log(`Application will run on port: ${port}`);
    console.log(`Database URL: ${dbUrl.substring(0, 20)}...`);
    console.log(
      `Running in ${this.configService.isProduction() ? 'production' : 'development'} mode`,
    );
  }
}
```

### In a feature module (feature-specific config)

```typescript
const chatConfigSchema = z.object({
  CHAT_WEBSOCKET_PORT: z.string().default('3001'),
  CHAT_MAX_CONNECTIONS: z.string().transform(Number).default('1000'),
  CHAT_IDLE_TIMEOUT: z.string().transform(Number).default('300000'),
  CHAT_MESSAGE_LIMIT: z.string().transform(Number).default('500'),
});

type ChatConfig = z.infer<typeof chatConfigSchema>;

// Service using the feature config
@Injectable()
export class ChatService {
  private wsPort: string;
  private maxConnections: number;

  constructor(@Inject(CHAT_CONFIG) private readonly chatConfig: ConfigService<ChatConfig>) {
    this.wsPort = this.chatConfig.get('CHAT_WEBSOCKET_PORT');
    this.maxConnections = this.chatConfig.get('CHAT_MAX_CONNECTIONS');

    console.log(`Chat WebSocket server will run on port: ${this.wsPort}`);
    console.log(`Maximum connections allowed: ${this.maxConnections}`);
  }
}

// Feature Module
@Module({
  imports: [
    ConfigModule.forFeature({
      token: CHAT_CONFIG,
      configSchema: chatConfigSchema as z.ZodSchema<any>,
      serviceName: 'ChatConfigService',
    }),
  ],
  providers: [ChatService],
  exports: [ChatService],
})
export class ChatFeatureModule {}
```

### Outside of NestJS (e.g., in scripts or standalone apps)

```typescript
export function standaloneExample(): void {
  const configService = createConfigService({
    configSchema: appConfigSchema as z.ZodSchema<any>,
    envFilePath: '.env',
    alternativeEnvFiles: ['.env.local'],
    requiredVariables: ['DATABASE_URL', 'JWT_SECRET'],
    serviceName: 'StandaloneConfig',
  });

  // Use the config service
  const config = configService.getAll();
  console.log('Standalone app configuration loaded:', {
    environment: config.NODE_ENV,
    port: config.PORT,
    hasRedis: !!config.REDIS_HOST,
  });

  // Check environment
  if (configService.isDevelopment()) {
    console.log('Running in development mode');
  }
}
```

## Migration

If you are currently using a app-specific `ConfigService`, you can migrate to the generic
`ConfigService` from `@blackjet/common` by following the steps below:

### Before (app-specific)

```typescript
import { ConfigService } from './shared/config/config.service';
import { AppConfig, configSchema } from './shared/config/config.schema';

@Injectable()
export class MyService {
  constructor(private readonly configService: ConfigService) {
    const dbUrl = this.configService.get('DATABASE_URL');
  }
}
```

### After (using @blackjet/common)

```typescript
import { ConfigService } from '@blackjet/common';
import { AppConfig } from './shared/config/config.schema';

@Injectable()
export class MyService {
  constructor(private readonly configService: ConfigService<AppConfig>) {
    const dbUrl = this.configService.get('DATABASE_URL'); // Still type-safe!
  }
}
```
