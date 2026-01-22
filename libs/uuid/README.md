# @blackjet/logger

A scalable, high-performance logging library designed for NestJS and ExpressJS applications in the Blackjet monorepo.

## Features

- 🚀 High-performance logging with Winston
- 🔄 Request context tracking with AsyncLocalStorage
- 🧩 Easy integration with NestJS and ExpressJS
- 🔍 Compatible with Drizzle ORM for database logging
- 📊 Support for Sentry, Datadog, and other monitoring tools
- 🎨 Pretty-formatted logs in development
- 🔧 Structured JSON logging in production

## Installation

The library is already available in your monorepo. You can use it by adding it as a dependency in your app's package.json:

```json
{
  "dependencies": {
    "@blackjet/logger": "workspace:*"
  }
}
```

## Usage

### Configuration

The logger can be configured via environment variables:

| Environment Variable      | Description                                   | Default                   |
|---------------------------|-----------------------------------------------|---------------------------|
| APP_NAME                  | Application name                              | 'blackjet-app'            |
| NODE_ENV                  | Environment (development, production, test)   | 'development'             |
| LOGGING_ENABLED           | Enable/disable logging                        | true                      |
| LOG_LEVEL                 | Minimum log level to include                  | 'debug' in dev, 'info' in prod |
| DEBUG_SERVICES            | Comma-separated list of services to debug     | -                         |
| LOG_PRINT_METADATA        | Print metadata in development logs            | true                      |
| LOG_PRINT_STACKTRACE      | Print stack traces in development logs        | true                      |
| LOG_INCLUDED_SERVICES     | Services to include (if empty, include all)   | []                        |
| LOG_EXCLUDED_SERVICES     | Services to exclude from logging              | []                        |
| DATADOG_ENABLED           | Enable Datadog integration                    | false                     |
| DATADOG_API_KEY           | Datadog API key                              | -                         |
| SENTRY_ENABLED            | Enable Sentry integration                     | false                     |
| SENTRY_DSN                | Sentry DSN                                    | -                         |

### Basic Usage

```typescript
import { Logger } from '@blackjet/logger';

// Create a logger instance for your service
const logger = new Logger('UserService');

// Log at different levels
logger.debug('Debug message', { userId: 123 });
logger.info('User created', { userId: 123, email: 'user@example.com' });
logger.warn('Password reset requested', { userId: 123 });
logger.error('Failed to create user', { 
  error: new Error('Database connection failed'),
  userId: 123 
});
```

### With NestJS

#### In main.ts

```typescript
import { NestFactory } from '@nestjs/core';
import { NestLogger } from '@blackjet/logger';
import { AppModule } from './app.module';

async function bootstrap() {
  // Create a logger for the application
  const logger = new NestLogger('AppBootstrap');
  
  // Use the logger during application bootstrap
  const app = await NestFactory.create(AppModule, {
    logger,
  });
  
  await app.listen(3000);
  logger.log('Application started on port 3000');
}

bootstrap();
```

#### In a module

```typescript
import { Module } from '@nestjs/common';
import { LoggerModule } from './logger.module';
import { UserController } from './user.controller';
import { UserService } from './user.service';

@Module({
  imports: [LoggerModule],
  controllers: [UserController],
  providers: [UserService],
})
export class UserModule {}
```

#### Create a Logger module

```typescript
import { Module, Global } from '@nestjs/common';
import { NestLogger } from '@blackjet/logger';

// Custom provider for the NestLogger
const loggerProvider = {
  provide: 'LOGGER',
  useFactory: () => {
    return new NestLogger('MyApp');
  },
};

@Global()
@Module({
  providers: [loggerProvider],
  exports: [loggerProvider],
})
export class LoggerModule {}
```

#### In a service

```typescript
import { Injectable, Inject } from '@nestjs/common';
import { NestLogger } from '@blackjet/logger';

@Injectable()
export class UserService {
  constructor(@Inject('LOGGER') private readonly logger: NestLogger) {
    // The logger is injected and ready to use
  }

  async createUser(userData: any) {
    this.logger.log('Creating user', userData);
    
    try {
      // User creation logic
      return { id: 123 };
    } catch (error) {
      this.logger.error('Failed to create user', { error, userData });
      throw error;
    }
  }
}
```

### With ExpressJS

#### Setting up Express middleware

```typescript
import express from 'express';
import { expressRequestLogger, expressErrorLogger, Logger } from '@blackjet/logger';

const app = express();
const serviceName = 'ExpressAPI';

// Add request logging middleware (should be early in the middleware chain)
app.use(expressRequestLogger(serviceName));

// Your route handlers
app.get('/users', (req, res) => {
  // You can create a logger in any handler
  const logger = new Logger(serviceName);
  logger.info('Getting users list');
  
  res.json({ users: [] });
});

// Error handling middleware (should be after all route handlers)
app.use(expressErrorLogger(serviceName));

app.listen(3000, () => {
  const logger = new Logger(serviceName);
  logger.info('Express server started on port 3000');
});
```

### With Drizzle ORM

```typescript
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { createDrizzleLogger } from '@blackjet/logger';

// Create a PostgreSQL pool
const pool = new Pool({
  // your database config
});

// Create a Drizzle instance with logging
const db = drizzle(pool, {
  logger: createDrizzleLogger('DatabaseService'),
});
```

## Advanced Usage

### Request Context Tracking

The logger uses AsyncLocalStorage to track request context throughout the request lifecycle:

```typescript
import { beginLogScope, getLogContext, setLogContext, Logger } from '@blackjet/logger';

// In your middleware
app.use((req, res, next) => {
  const requestId = req.headers['x-request-id'] || generateRequestId();
  const containerId = process.env.HOSTNAME || 'local';
  
  // Begin a log scope for this request
  beginLogScope(requestId, containerId, { path: req.path }, () => {
    next();
  });
});

// Later in your application
function processUserData(userId) {
  // Add to the current log context
  setLogContext('userId', userId);
  
  const logger = new Logger('UserProcessor');
  
  // This log will automatically include requestId, containerId, path, and userId
  logger.info('Processing user data');
}
```

### Integrating with Sentry

```typescript
import * as Sentry from '@sentry/node';
import { Logger, SentryTransport } from '@blackjet/logger';
import { createLogger } from 'winston';

// Initialize Sentry
Sentry.init({
  dsn: process.env.SENTRY_DSN,
  environment: process.env.NODE_ENV,
});

// Create a custom logger with Sentry transport
const logger = new Logger('MyService');
logger._rootLogger.add(
  new SentryTransport({
    sentryClient: Sentry,
    environment: process.env.NODE_ENV,
  })
);

// Now errors will be sent to Sentry
logger.error('This error will be logged to Sentry', { 
  error: new Error('Something went wrong') 
});
```

## Contributing

1. Make your changes in the `libs/logger` directory
2. Run `pnpm build` to build the library
3. Test your changes in an app that uses the logger

## License

MIT