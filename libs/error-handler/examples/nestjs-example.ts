import { Module, Controller, Get, HttpException, HttpStatus } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';

import {
  ErrorHandlerModule,
  ErrorHandlerService,
  CaptureException,
  TraceMethod,
  SentryMonitored,
  ErrorHandlerConfigBuilder,
} from '../src';

/**
 * Example service with Sentry monitoring
 */
@SentryMonitored({ trace: true, breadcrumbs: true })
class ExampleService {
  async fetchData(id: string): Promise<unknown> {
    // This method will be automatically traced and errors captured
    if (!id) {
      throw new Error('ID is required');
    }

    return { id, data: 'example' };
  }

  @TraceMethod('database.query')
  async queryDatabase(query: string): Promise<unknown> {
    // This method will create a span for performance monitoring
    await new Promise(resolve => setTimeout(resolve, 100));
    return { query, results: [] };
  }
}

/**
 * Example controller with error handling
 */
@Controller('example')
class ExampleController {
  constructor(
    private readonly exampleService: ExampleService,
    private readonly errorHandler: ErrorHandlerService,
  ) {}

  @Get('success')
  async getSuccess(): Promise<unknown> {
    // Add breadcrumb for tracking
    this.errorHandler.addBreadcrumb({
      message: 'Fetching success data',
      category: 'example',
      level: 'info',
    });

    return { message: 'Success!' };
  }

  @Get('error')
  @CaptureException({ rethrow: true })
  async getError(): Promise<unknown> {
    // This will be captured by the decorator
    throw new Error('Example error');
  }

  @Get('http-error')
  async getHttpError(): Promise<unknown> {
    // This will be captured by the global filter
    throw new HttpException('Not Found', HttpStatus.NOT_FOUND);
  }

  @Get('traced')
  @TraceMethod('example.traced')
  async getTraced(): Promise<unknown> {
    // This method will be traced for performance monitoring
    const data = await this.exampleService.fetchData('123');
    const results = await this.exampleService.queryDatabase('SELECT * FROM users');

    return { data, results };
  }

  @Get('manual-capture')
  async getManualCapture(): Promise<unknown> {
    try {
      // Some risky operation
      throw new Error('Manual error');
    } catch (error) {
      // Manually capture with context
      const eventId = this.errorHandler.captureException(error, {
        tags: {
          controller: 'ExampleController',
          method: 'getManualCapture',
        },
        extra: {
          timestamp: new Date().toISOString(),
        },
        user: {
          id: '123',
          email: 'user@example.com',
        },
      });

      return {
        error: 'An error occurred',
        eventId,
      };
    }
  }
}

/**
 * Example application module
 */
@Module({
  imports: [
    // Configure error handler module
    ErrorHandlerModule.forRoot({
      config: new ErrorHandlerConfigBuilder(
        process.env.SENTRY_DSN || 'https://test@sentry.io/123456',
      )
        .withEnvironment(process.env.NODE_ENV || 'development')
        .withRelease(process.env.APP_VERSION || '1.0.0')
        .withSampleRate(0.9)
        .withTracesSampleRate(0.1)
        .withInitialTags({
          app: 'nestjs-example',
          region: 'us-east-1',
        })
        .withSecurity({
          enablePiiFiltering: true,
          maxDepth: 10,
        })
        .build(),
      useGlobalFilters: true,
      useGlobalInterceptors: true,
    }),
  ],
  controllers: [ExampleController],
  providers: [ExampleService],
})
class AppModule {}

/**
 * Bootstrap the application
 */
async function bootstrap() {
  const app = await NestFactory.create(AppModule);

  // The error handler is automatically configured via the module
  // Global filters and interceptors are set up if enabled

  await app.listen(3000);
  console.log('NestJS application with Sentry error handling is running on http://localhost:3000');
  console.log('Try these endpoints:');
  console.log('  GET /example/success - Success response');
  console.log('  GET /example/error - Throws a regular error');
  console.log('  GET /example/http-error - Throws an HTTP exception');
  console.log('  GET /example/traced - Demonstrates performance tracing');
  console.log('  GET /example/manual-capture - Manual error capture');
}

// Run the example
if (require.main === module) {
  bootstrap().catch(console.error);
}

export { AppModule, ExampleController, ExampleService };
