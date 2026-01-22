// Core exports
export { SentryClient } from './core/sentry-client';

// Configuration exports
export {
  createConfigFromEnv,
  ErrorHandlerConfigBuilder,
  getDefaultConfig,
} from './config/error-handler.config';

// Interface exports
// eslint-disable-next-line simple-import-sort/exports
export { ErrorSeverity, FrameworkType } from './interfaces/error-handler.interface';
export type {
  Breadcrumb,
  CircuitBreakerState,
  ErrorContext,
  ErrorEvent,
  ErrorHandlerConfig,
  ErrorMetadata,
  ErrorStatistics,
  ExpressErrorHandlerOptions,
  HttpContext,
  IErrorHandler,
  ITransaction,
  NestErrorHandlerModuleOptions,
  RateLimiterConfig,
  SecurityConfig,
  SentryIntegrationConfig,
} from './interfaces/error-handler.interface';

// NestJS adapter exports
export {
  AddBreadcrumb,
  CaptureException,
  // Constants
  ERROR_HANDLER_CONFIG,
  ERROR_HANDLER_SERVICE,
  ErrorHandlerModule,
  ErrorHandlerService,
  InjectErrorContext,
  InjectSentryClient,
  METADATA_KEYS,
  SentryContext,
  SentryExceptionFilter,
  SentryInterceptor,
  SentryMetadata,
  SentryMonitored,
  // Decorators
  SkipSentry,
  TraceMethod,
} from './adapters/nestjs';

// Express adapter exports
export {
  asyncErrorWrapper,
  createErrorMiddleware,
  createRequestMiddleware,
  initializeSentry,
} from './adapters/express';

// Utility exports
export { createSafeError, sanitizeError } from './utils/error-sanitizer';
export {
  createHttpContext,
  createHttpContextFromNestJS,
  extractRequestId,
  extractUserFromRequest,
} from './utils/http-context';
export {
  isZodValidationException,
  loadZodValidationException,
} from './utils/optional-dependencies';
export { safeSerialize } from './utils/websocket-context';

// Type exports
export type {
  ApiErrorResponse,
  ArgumentsHostWithHandler,
  CustomException,
  ErrorInfo,
  HttpExceptionResponse,
  RequestUser,
  RequestWithUser,
  ValidationErrorDetail,
  ZodErrorShape,
  ZodValidationExceptionClass,
  ZodValidationExceptionType,
} from './types';
export {
  getProperty,
  hasProperty,
  isArray,
  isCustomException,
  isError,
  isNumber,
  isObject,
  isString,
} from './types';

// Re-export Sentry types that users might need
export type { Client, Hub, Scope, SeverityLevel, User } from '@sentry/types';
