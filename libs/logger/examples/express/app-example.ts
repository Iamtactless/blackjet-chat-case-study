/**
 * Example ExpressJS integration with the @blackjet/logger library
 *
 * This example demonstrates how to:
 * 1. Set up request logging middleware
 * 2. Integrate with Drizzle ORM
 * 3. Use the logger throughout an Express application
 * 4. Handle errors with proper logging
 */

import * as Sentry from '@sentry/node';
import { json, urlencoded } from 'body-parser';
import cors from 'cors';
import { drizzle } from 'drizzle-orm/postgres-js';
import express from 'express';
import postgres from 'postgres';

// Import from our logger library
import {
  createDrizzleLogger,
  expressErrorLogger,
  expressRequestLogger,
  Logger,
  SentryTransport,
} from '@blackjet/logger';

// Create the Express app
const app = express();
const PORT = process.env.PORT || 3000;
const SERVICE_NAME = 'ExpressAPI';

// Create a main application logger
const logger = new Logger(SERVICE_NAME);

// Set up Sentry if configured
if (process.env.SENTRY_DSN) {
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.NODE_ENV || 'development',
  });

  // Add Sentry transport to the logger (using internal _rootLogger)
  const rootLogger = (logger as any)._rootLogger;
  if (rootLogger) {
    rootLogger.add(
      new SentryTransport({
        sentryClient: Sentry,
        environment: process.env.NODE_ENV,
      }),
    );
  }

  // Use Sentry request handler
  app.use(Sentry.Handlers.requestHandler());
}

let databaseUrl: string;

// Set up database connection with logging
const setupDatabase = () => {
  // SQL client with Drizzle
  const connectionString = databaseUrl || 'postgres://user:password@localhost:5432/db';
  const client = postgres(connectionString);

  // Create a Drizzle instance with logger
  const db = drizzle(client, {
    logger: createDrizzleLogger(SERVICE_NAME),
  });

  return { client, db };
};

const { db } = setupDatabase();

// Configure middlewares
app.use(cors());
app.use(json());
app.use(urlencoded({ extended: true }));

// Apply request logging middleware (place early in the middleware chain)
app.use(expressRequestLogger(SERVICE_NAME));

// Example user router
const userRouter = express.Router();

userRouter.get('/', async (req, res, next) => {
  try {
    logger.info('Fetching all users');

    // This would use the actual schema in a real application
    const users = await db.query.users.findMany();

    logger.info(`Retrieved ${users.length} users`);
    res.json({ users });
  } catch (error) {
    logger.error('Failed to fetch users', { error });
    next(error);
  }
});

userRouter.post('/', async (req, res, next) => {
  try {
    const userData = req.body;
    logger.info('Creating new user', { userData });

    // This would use the actual schema in a real application
    const newUser = await db.insert('users').values(userData).returning();

    logger.info('User created successfully', { userId: newUser.id });
    res.status(201).json(newUser);
  } catch (error) {
    logger.error('Failed to create user', { error, userData: req.body });
    next(error);
  }
});

// Register routes
app.use('/api/users', userRouter);

// Add health check endpoint
app.get('/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

// Apply error logging middleware (place late in the middleware chain, before error handlers)
app.use(expressErrorLogger(SERVICE_NAME));

// If using Sentry, add its error handler
if (process.env.SENTRY_DSN) {
  app.use(Sentry.Handlers.errorHandler());
}

// Global error handler
app.use((err, req, res, next) => {
  const statusCode = err.statusCode || 500;
  const message = err.message || 'Internal Server Error';

  res.status(statusCode).json({
    error: {
      message,
      ...(process.env.NODE_ENV === 'development' && { stack: err.stack }),
    },
  });
});

// Start the server
if (require.main === module) {
  app.listen(PORT, () => {
    logger.info(`Express server running on port ${PORT}`);

    // Log environment info
    logger.info('Environment information', {
      nodeEnv: process.env.NODE_ENV || 'development',
      nodeVersion: process.version,
    });
  });
}

// For testing
export default app;

/**
 * This is an example file to demonstrate usage.
 * In a real application, you would split these components into separate files.
 */
