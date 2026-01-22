# @blackjet/error-handler

Comprehensive Sentry error handling library for NestJS and ExpressJS applications with strong TypeScript support, security features, and performance monitoring.

## Features

- **Framework Support**: First-class support for both NestJS and ExpressJS
- **Security First**: Built-in PII filtering and data sanitization
- **Performance Monitoring**: Transaction tracing and performance metrics
- **Strong TypeScript**: Fully typed with no `any` types
- **Error Context**: Rich error context with user info, tags, and breadcrumbs
- **Flexible Configuration**: Environment-based configuration with builder pattern
- **Comprehensive Testing**: High test coverage with unit and integration tests
- **Decorators**: Convenient decorators for NestJS methods and classes

## Installation

```bash
pnpm add @blackjet/error-handler
```

## Quick Start

### NestJS

```typescript
import { Module } from '@nestjs/common';
import { ErrorHandlerModule, ErrorHandlerConfigBuilder } from '@blackjet/error-handler';

@Module({
  imports: [
    ErrorHandlerModule.forRoot({
      config: new ErrorHandlerConfigBuilder(process.env.SENTRY_DSN)
        .withEnvironment(process.env.NODE_ENV)
        .withRelease(process.env.APP_VERSION)
        .build(),
      useGlobalFilters: true,
      useGlobalInterceptors: true,
    }),
  ],
})
export class AppModule {}
```

### ExpressJS

```typescript
import express from 'express';
import { 
  initializeSentry, 
  createRequestMiddleware, 
  createErrorMiddleware,
  ErrorHandlerConfigBuilder 
} from '@blackjet/error-handler';

const app = express();

// Configure Sentry
const config = new ErrorHandlerConfigBuilder(process.env.SENTRY_DSN)
  .withEnvironment(process.env.NODE_ENV)
  .withRelease(process.env.APP_VERSION)
  .build();

// Initialize Sentry
initializeSentry(app, config);

// Add request tracking
app.use(createRequestMiddleware());

// Your routes here...

// Add error handling (must be last)
app.use(createErrorMiddleware());
```

## Configuration

### Using ConfigBuilder

```typescript
const config = new ErrorHandlerConfigBuilder(dsn)
  .withEnvironment('production')
  .withRelease('v1.0.0')
  .withSampleRate(0.9)
  .withTracesSampleRate(0.1)
  .withServerName('api-server-1')
  .withInitialTags({
    app: 'my-app',
    region: 'us-east-1',
  })
  .withIgnoredErrors(['NetworkError', /TimeoutError/])
  .withIgnoredTransactions(['/health', '/metrics'])
  .withSecurity({
    enablePiiFiltering: true,
    redactedFields: ['password', 'token', 'apiKey'],
    maxDepth: 10,
    maxStringLength: 1000,
  })
  .build();
```

### Using Environment Variables

```bash
# .env file
SENTRY_DSN=https://your-dsn@sentry.io/project-id
SENTRY_ENVIRONMENT=production
SENTRY_RELEASE=v1.0.0
SENTRY_SAMPLE_RATE=0.9
SENTRY_TRACES_SAMPLE_RATE=0.1
SENTRY_DEBUG=false
SENTRY_SERVER_NAME=api-server-1
SENTRY_MAX_BREADCRUMBS=100
SENTRY_TAG_app=my-app
SENTRY_TAG_region=us-east-1
```

```typescript
import { createConfigFromEnv } from '@blackjet/error-handler';

const config = createConfigFromEnv();
```

## NestJS Features

### Decorators

#### @CaptureException
Automatically capture exceptions in methods:

```typescript
@CaptureException({ rethrow: true, level: 'error' })
async riskyOperation() {
  // Exceptions will be automatically captured
}
```

#### @TraceMethod
Add performance monitoring to methods:

```typescript
@TraceMethod('database.query')
async queryDatabase() {
  // Method execution will be traced
}
```

#### @SentryMonitored
Monitor all methods in a class:

```typescript
@SentryMonitored({ trace: true, breadcrumbs: true })
class MyService {
  // All methods will be monitored
}
```

#### @AddBreadcrumb
Add breadcrumbs before method execution:

```typescript
@AddBreadcrumb({ 
  message: 'Processing payment',
  category: 'payment',
  level: 'info'
})
async processPayment() {
  // Breadcrumb will be added before execution
}
```

### Service Injection

```typescript
import { ErrorHandlerService } from '@blackjet/error-handler';

@Injectable()
export class MyService {
  constructor(private errorHandler: ErrorHandlerService) {}

  async doSomething() {
    try {
      // risky operation
    } catch (error) {
      this.errorHandler.captureException(error, {
        tags: { service: 'MyService' },
        extra: { method: 'doSomething' },
      });
    }
  }
}
```

## Express Features

### Async Error Wrapper

Handle async errors properly:

```typescript
import { asyncErrorWrapper } from '@blackjet/error-handler';

app.get('/async', asyncErrorWrapper(async (req, res) => {
  // Async errors will be caught
  const data = await fetchData();
  res.json(data);
}));
```

### Manual Error Capture

```typescript
import { SentryClient } from '@blackjet/error-handler';

const client = SentryClient.getInstance();

app.get('/manual', (req, res) => {
  try {
    // risky operation
  } catch (error) {
    const eventId = client.captureException(error, {
      user: { id: req.user?.id },
      tags: { endpoint: '/manual' },
    });
    
    res.status(500).json({ error: 'Error reported', eventId });
  }
});
```

## Security Features

### PII Filtering

The library automatically filters sensitive information:

- **Redacted Fields**: password, token, apiKey, creditCard, ssn, etc.
- **Pattern Matching**: Credit cards, emails, phone numbers, SSNs
- **URL Sanitization**: Removes credentials and tokens from URLs
- **SQL Sanitization**: Redacts sensitive data from SQL queries
- **Stack Trace Cleaning**: Removes user paths from stack traces

### Custom Security Configuration

```typescript
.withSecurity({
  enablePiiFiltering: true,
  redactedFields: ['customSecret', 'privateKey'],
  redactedPatterns: [/custom-pattern/g],
  maxDepth: 10,
  maxStringLength: 1000,
  sanitizeSql: true,
  sanitizeUrls: true,
})
```

## Performance Monitoring

### Transaction Tracing

```typescript
const transaction = client.startTransaction('operation-name', 'operation-type');

try {
  // Perform operations
  transaction.setData('key', 'value');
  transaction.setTag('tag', 'value');
  transaction.setStatus('ok');
} catch (error) {
  transaction.setStatus('internal_error');
  throw error;
} finally {
  transaction.finish();
}
```

## Error Context

### User Context

```typescript
client.setUser({
  id: '123',
  email: 'user@example.com',
  username: 'johndoe',
});
```

### Tags

```typescript
client.setTags({
  version: '1.0.0',
  environment: 'production',
  feature: 'payment',
});
```

### Extra Data

```typescript
client.setExtra('requestId', 'req-123');
client.setExtra('timestamp', new Date().toISOString());
```

### Breadcrumbs

```typescript
client.addBreadcrumb({
  message: 'User clicked button',
  category: 'ui',
  level: 'info',
  data: { buttonId: 'submit' },
});
```

## Testing

The library includes comprehensive test coverage:

```bash
# Run tests
pnpm --filter @blackjet/error-handler test

# Run tests with coverage
pnpm --filter @blackjet/error-handler test:coverage

# Run tests in watch mode
pnpm --filter @blackjet/error-handler test:watch
```

## Examples

See the `examples/` directory for complete examples:

- `nestjs-example.ts` - Full NestJS application example
- `express-example.ts` - Full Express application example

## Best Practices

1. **Initialize Early**: Initialize Sentry as early as possible in your application
2. **Use Environment Config**: Use environment variables for production configuration
3. **Enable PII Filtering**: Always enable PII filtering in production
4. **Set Sample Rates**: Adjust sample rates based on traffic volume
5. **Add Context**: Always add relevant context to errors
6. **Use Breadcrumbs**: Add breadcrumbs for better error tracking
7. **Monitor Performance**: Use transaction tracing for critical operations
8. **Test Error Handling**: Test your error handling in development

## Migration from @blackjet/logger

If you're currently using the basic Sentry integration from `@blackjet/logger`:

1. Install `@blackjet/error-handler`
2. Replace logger Sentry configuration with ErrorHandlerModule/middleware
3. Update error capture calls to use the new service/client
4. Add decorators to methods for automatic monitoring
5. Configure security features for PII protection

## License

MIT