/**
 * Example NestJS integration with the @blackjet/logger library
 *
 * This example demonstrates how to:
 * 1. Set up the Logger Module in a NestJS application
 * 2. Integrate with Drizzle ORM
 * 3. Use the logger in services and controllers
 * 4. Configure Sentry integration
 */

import {
  Body,
  Controller,
  Get,
  Injectable,
  MiddlewareConsumer,
  Module,
  NestModule,
  Post,
} from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import * as Sentry from '@sentry/node';
import { drizzle } from 'drizzle-orm/postgres-js';
import postgres from 'postgres';

// Import from our logger library
import {
  configureSentryForLogger,
  createDrizzleLogger,
  Logger,
  LoggerModule,
  NestLogger,
} from '@blackjet/logger';

let databaseUrl: string;

// Database connection setup
const setupDatabase = () => {
  // SQL client with Drizzle
  const connectionString = databaseUrl || 'postgres://user:password@localhost:5432/db';
  const client = postgres(connectionString);

  // Create a Drizzle instance with logger
  const db = drizzle(client, {
    logger: createDrizzleLogger('DatabaseService'),
  });

  return { client, db };
};

// Example user service
@Injectable()
class UserService {
  private logger: Logger;
  private db: any;

  constructor() {
    this.logger = new Logger('UserService');
    const { db } = setupDatabase();
    this.db = db;
  }

  async findAllUsers() {
    this.logger.info('Fetching all users');
    // This would use the actual schema in a real application
    return this.db.query.users.findMany();
  }

  async createUser(userData: any) {
    this.logger.info('Creating new user', { userData });

    try {
      // This would use the actual schema in a real application
      const newUser = await this.db.insert('users').values(userData).returning();
      this.logger.info('User created successfully', { userId: newUser.id });
      return newUser;
    } catch (error) {
      this.logger.error('Failed to create user', { error, userData });
      throw error;
    }
  }
}

// Example controller
@Controller('users')
class UserController {
  constructor(private readonly userService: UserService) {}

  @Get()
  async getUsers() {
    return this.userService.findAllUsers();
  }

  @Post()
  async createUser(@Body() userData: any) {
    return this.userService.createUser(userData);
  }
}

// Create the app module
@Module({
  imports: [
    // Set up the logger module
    LoggerModule.forRoot({
      serviceName: 'UserAPI',
      isGlobal: true,
      useLoggingMiddleware: true,
    }),
  ],
  controllers: [UserController],
  providers: [UserService],
})
class AppModule implements NestModule {
  configure(consumer: MiddlewareConsumer) {
    // Apply logging middleware to all routes
    consumer.apply().forRoutes('*');
  }
}

// Bootstrap the application
async function bootstrap() {
  // Initialize Sentry (if needed)
  if (process.env.SENTRY_DSN) {
    Sentry.init({
      dsn: process.env.SENTRY_DSN,
      environment: process.env.NODE_ENV || 'development',
    });
  }

  // Create the base application logger
  const appLogger = new NestLogger('Bootstrap');

  // Create the NestJS application
  const app = await NestFactory.create(AppModule, {
    logger: appLogger,
  });

  // Configure Sentry for the logger (if needed)
  if (process.env.SENTRY_DSN) {
    configureSentryForLogger(appLogger.getInstance(), Sentry, process.env.NODE_ENV);
  }

  // Start the application
  const port = process.env.PORT || 3000;
  await app.listen(port);

  appLogger.log(`Application is running on: http://localhost:${port}`);
}

// Don't actually run this when importing the file
// bootstrap().catch(err => console.error('Bootstrap error:', err));

/**
 * This is an example file to demonstrate usage.
 * In a real application, you would split these components into separate files.
 */
