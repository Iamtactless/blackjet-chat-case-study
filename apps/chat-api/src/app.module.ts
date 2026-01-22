import { MultiAuthModule } from '@blackjet/auth';
import {
  APPROVED_ERROR_CONSTANTS,
  ZOD_VALIDATION_ERROR_CODE,
} from '@blackjet/common';
import {
  ErrorHandlerConfigBuilder,
  ErrorHandlerModule,
} from '@blackjet/error-handler';
import { Module } from '@nestjs/common';
import { APP_GUARD, APP_PIPE, RouterModule } from '@nestjs/core';
import { EventEmitterModule } from '@nestjs/event-emitter';
import { ScheduleModule } from '@nestjs/schedule';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { ZodValidationPipe } from 'nestjs-zod';

import { AuthModule } from './modules/auth/auth.module';
import { ChatModule } from './modules/chat/chat.module';
import { SharedModule } from './shared/shared.module';

@Module({
  imports: [
    // Multi-Authentication (supports both admin and user)
    MultiAuthModule.forRoot({
      admin: {
        secret: process.env.ADMIN_JWT_SECRET || 'admin-secret',
        expiresIn: process.env.ADMIN_JWT_EXPIRATION || '7d',
        issuer: 'blackjet-admin',
      },
      user: {
        secret: process.env.USER_JWT_SECRET || 'user-secret',
        expiresIn: process.env.USER_JWT_EXPIRATION || '30d',
        issuer: 'blackjet-user',
      },
      default: 'user',
    }),

    // Event emitter for real-time events
    EventEmitterModule.forRoot({
      wildcard: true,
      delimiter: '.',
      maxListeners: 10,
      verboseMemoryLeak: true,
    }),

    // Rate limiting
    ThrottlerModule.forRoot([
      {
        ttl: 60, // Time-to-live in seconds
        limit: 10, // Number of requests allowed in the TTL
      },
    ]),

    // Error handler (Sentry) with WebSocket support
    ErrorHandlerModule.forRoot({
      config: new ErrorHandlerConfigBuilder(process.env.CHAT_SENTRY_DSN || '')
        .withEnvironment(process.env.NODE_ENV || 'development')
        .withRelease(process.env.APP_VERSION || '1.0.0')
        .withAllowedErrorCodes(
          Object.values(APPROVED_ERROR_CONSTANTS)
            .map((m) => m.code)
            .concat([ZOD_VALIDATION_ERROR_CODE]),
        )
        .build(),
      useGlobalFilters: true,
      useGlobalInterceptors: true,
      useGlobalWebSocketFilters: true,
    }),

    // Schedule module for cron jobs
    ScheduleModule.forRoot(),

    // Domain modules
    AuthModule,
    ChatModule,

    // Core shared services
    // Note: it should below the chat module to avoid circular dependency issues
    SharedModule,

    // Router module to handle nested routes
    RouterModule.register([]),
  ],
  controllers: [],
  providers: [
    {
      provide: APP_PIPE,
      useClass: ZodValidationPipe,
    },
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
})
export class AppModule {}
