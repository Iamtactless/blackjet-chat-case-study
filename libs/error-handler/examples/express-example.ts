import express, { Request, Response } from 'express';

import {
  initializeSentry,
  createRequestMiddleware,
  createErrorMiddleware,
  asyncErrorWrapper,
  ErrorHandlerConfigBuilder,
  SentryClient,
} from '../src';

/**
 * Create and configure Express application with Sentry error handling
 */
function createApp() {
  const app = express();

  // Parse JSON bodies
  app.use(express.json());

  // Configure Sentry
  const config = new ErrorHandlerConfigBuilder(
    process.env.SENTRY_DSN || 'https://test@sentry.io/123456',
  )
    .withEnvironment(process.env.NODE_ENV || 'development')
    .withRelease(process.env.APP_VERSION || '1.0.0')
    .withSampleRate(0.9)
    .withTracesSampleRate(0.1)
    .withInitialTags({
      app: 'express-example',
      region: 'us-east-1',
    })
    .withIgnoredPaths(['/health', '/metrics'])
    .withSecurity({
      enablePiiFiltering: true,
      maxDepth: 10,
    })
    .build();

  // Initialize Sentry
  initializeSentry(app, config);

  // Add request tracking middleware
  app.use(
    createRequestMiddleware({
      captureRequestBody: true,
      ignorePaths: [/^\/health/, /^\/metrics/],
      ignoreMethods: ['OPTIONS'],
      requestIdHeader: 'x-request-id',
      exposeErrorDetails: process.env.NODE_ENV !== 'production',
    }),
  );

  // Get Sentry client for manual operations
  const sentryClient = SentryClient.getInstance();

  // Example routes
  app.get('/', (req: Request, res: Response) => {
    res.json({ message: 'Express app with Sentry error handling' });
  });

  // Success endpoint
  app.get('/success', (req: Request, res: Response) => {
    // Add breadcrumb
    sentryClient.addBreadcrumb({
      message: 'Success endpoint accessed',
      category: 'express',
      level: 'info',
      data: {
        path: req.path,
        method: req.method,
      },
    });

    res.json({ status: 'success', message: 'Everything is working!' });
  });

  // Synchronous error
  app.get('/error', (_req: Request, _res: Response) => {
    throw new Error('Synchronous error example');
  });

  // Async error with wrapper
  app.get(
    '/async-error',
    asyncErrorWrapper(async (_req: Request, _res: Response) => {
      await new Promise(resolve => setTimeout(resolve, 100));
      throw new Error('Asynchronous error example');
    }),
  );

  // Manual error capture
  app.get('/manual-error', (req: Request, res: Response) => {
    try {
      // Simulate some operation that fails
      throw new Error('Manual error capture');
    } catch (error) {
      // Manually capture with context
      const eventId = sentryClient.captureException(error, {
        tags: {
          endpoint: '/manual-error',
          errorType: 'manual',
        },
        extra: {
          requestId: req.get('x-request-id'),
          userAgent: req.get('user-agent'),
        },
        user: {
          id: '123',
          email: 'user@example.com',
        },
      });

      res.status(500).json({
        error: 'An error occurred',
        eventId,
        message: 'Error has been reported to Sentry',
      });
    }
  });

  // Custom error with status code
  app.get('/custom-error', (_req: Request, _res: Response) => {
    const error = new Error('Custom error with status') as Error & { status?: number };
    error.status = 400;
    throw error;
  });

  // Performance tracing example
  app.get(
    '/traced',
    asyncErrorWrapper(async (req: Request, res: Response) => {
      const transaction = sentryClient.startTransaction('express.traced', 'http.server');

      try {
        // Simulate database query
        transaction.setData('db.query', 'SELECT * FROM users');
        await new Promise(resolve => setTimeout(resolve, 50));

        // Simulate external API call
        transaction.setData('api.call', 'https://api.example.com/data');
        await new Promise(resolve => setTimeout(resolve, 100));

        transaction.setStatus('ok');
        res.json({
          message: 'Traced operation completed',
          duration: Date.now() - transaction.startTimestamp,
        });
      } catch (error) {
        transaction.setStatus('internal_error');
        throw error;
      } finally {
        transaction.finish();
      }
    }),
  );

  // Add message capture
  app.post('/message', express.json(), (req: Request, res: Response) => {
    const { message, level } = req.body;

    const eventId = sentryClient.captureMessage(message || 'Test message', level || 'info', {
      tags: {
        source: 'api',
      },
      extra: {
        timestamp: new Date().toISOString(),
      },
    });

    res.json({
      message: 'Message captured',
      eventId,
    });
  });

  // Health check (ignored by Sentry)
  app.get('/health', (req: Request, res: Response) => {
    res.json({ status: 'healthy' });
  });

  // Add error handling middleware (must be last)
  app.use(
    createErrorMiddleware({
      captureRequestBody: true,
      exposeErrorDetails: process.env.NODE_ENV !== 'production',
      errorResponseFormatter: (error: Error, req: Request) => ({
        error: {
          message: error.message,
          path: req.path,
          method: req.method,
          timestamp: new Date().toISOString(),
        },
      }),
    }),
  );

  return app;
}

/**
 * Start the server
 */
async function startServer() {
  const app = createApp();
  const port = process.env.PORT || 3001;

  app.listen(port, () => {
    console.log(
      `Express application with Sentry error handling is running on http://localhost:${port}`,
    );
    console.log('Try these endpoints:');
    console.log(`  GET http://localhost:${port}/ - Home`);
    console.log(`  GET http://localhost:${port}/success - Success response`);
    console.log(`  GET http://localhost:${port}/error - Synchronous error`);
    console.log(`  GET http://localhost:${port}/async-error - Asynchronous error`);
    console.log(`  GET http://localhost:${port}/manual-error - Manual error capture`);
    console.log(`  GET http://localhost:${port}/custom-error - Custom error with status`);
    console.log(`  GET http://localhost:${port}/traced - Performance tracing`);
    console.log(`  POST http://localhost:${port}/message - Capture message`);
    console.log(`  GET http://localhost:${port}/health - Health check (ignored)`);
  });
}

// Run the example
if (require.main === module) {
  startServer().catch(console.error);
}

export { createApp, startServer };
