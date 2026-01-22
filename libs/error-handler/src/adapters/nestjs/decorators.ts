import { SetMetadata, createParamDecorator, ExecutionContext } from '@nestjs/common';
import * as Sentry from '@sentry/node';

import { SentryClient } from '../../core/sentry-client';
import type {
  ErrorContext,
  ErrorMetadata,
  ErrorSeverity,
} from '../../interfaces/error-handler.interface';

/**
 * Metadata keys
 */
export const SENTRY_SKIP = 'sentry:skip';
export const SENTRY_CONTEXT = 'sentry:context';
export const SENTRY_METADATA = 'sentry:metadata';

/**
 * Decorator to skip Sentry error capture for specific routes/methods
 */
export const SkipSentry = () => SetMetadata(SENTRY_SKIP, true);

/**
 * Decorator to add custom Sentry context to errors
 */
export const SentryContext = (context: Partial<ErrorContext>) =>
  SetMetadata(SENTRY_CONTEXT, context);

/**
 * Decorator to add metadata for error tracking
 */
export const SentryMetadata = (metadata: ErrorMetadata) => SetMetadata(SENTRY_METADATA, metadata);

/**
 * Decorator to capture exceptions within a method
 */
export function CaptureException(options?: {
  rethrow?: boolean;
  context?: Partial<ErrorContext>;
  level?: 'error' | 'warning';
}) {
  return function (
    target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      try {
        const result = await originalMethod.apply(this, args);
        return result;
      } catch (error) {
        const client = SentryClient.getInstance();

        // Create context with method info
        const errorContext: ErrorContext = {
          ...options?.context,
          extra: {
            ...options?.context?.extra,
            method: propertyKey,
            class: target?.constructor?.name,
            args: args.length > 0 ? args : undefined,
          },
          level: options?.level as ErrorSeverity | undefined,
        };

        // Capture the exception
        client.captureException(error, errorContext);

        // Rethrow if requested (default: true)
        if (options?.rethrow !== false) {
          throw error;
        }

        return undefined;
      }
    };

    return descriptor;
  };
}

/**
 * Decorator to add performance monitoring to a method
 */
export function TraceMethod(operation?: string) {
  return function (
    target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      const op = operation || `${target?.constructor?.name}.${propertyKey}`;

      return Sentry.startSpan(
        {
          name: propertyKey,
          op,
          attributes: {
            class: target?.constructor?.name,
            method: propertyKey,
          },
        },
        async () => {
          return originalMethod.apply(this, args);
        },
      );
    };

    return descriptor;
  };
}

/**
 * Decorator to add breadcrumb before method execution
 */
export function AddBreadcrumb(options?: {
  message?: string;
  category?: string;
  level?: 'debug' | 'info' | 'warning' | 'error';
  type?: string;
}) {
  return function (
    target: unknown,
    propertyKey: string,
    descriptor: PropertyDescriptor,
  ): PropertyDescriptor {
    const originalMethod = descriptor.value;

    descriptor.value = async function (...args: unknown[]) {
      const client = SentryClient.getInstance();

      client.addBreadcrumb({
        message: options?.message || `Executing ${propertyKey}`,
        category: options?.category || 'method',
        level: options?.level || 'info',
        type: options?.type || 'default',
        data: {
          class: target?.constructor?.name,
          method: propertyKey,
          timestamp: Date.now(),
        },
      });

      return originalMethod.apply(this, args);
    };

    return descriptor;
  };
}

/**
 * Parameter decorator to inject error context
 */
export const InjectErrorContext = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): ErrorContext => {
    const request = ctx.switchToHttp().getRequest();
    const client = SentryClient.getInstance();

    return client.createErrorContextFromRequest(request);
  },
);

/**
 * Parameter decorator to inject Sentry client
 */
export const InjectSentryClient = createParamDecorator((): SentryClient => {
  return SentryClient.getInstance();
});

/**
 * Class decorator for adding Sentry monitoring to all methods
 */
export function SentryMonitored(options?: {
  skip?: string[];
  trace?: boolean;
  breadcrumbs?: boolean;
}) {
  return function <T extends { new (...args: unknown[]): object }>(constructor: T) {
    const prototype = constructor.prototype;
    const propertyNames = Object.getOwnPropertyNames(prototype);

    for (const propertyName of propertyNames) {
      if (propertyName === 'constructor') {
        continue;
      }

      if (options?.skip?.includes(propertyName)) {
        continue;
      }

      const descriptor = Object.getOwnPropertyDescriptor(prototype, propertyName);
      if (!descriptor || typeof descriptor.value !== 'function') {
        continue;
      }

      const originalMethod = descriptor.value;

      descriptor.value = async function (...args: unknown[]) {
        const client = SentryClient.getInstance();

        // Add breadcrumb if enabled
        if (options?.breadcrumbs !== false) {
          client.addBreadcrumb({
            message: `${constructor.name}.${propertyName}`,
            category: 'method',
            level: 'info',
            type: 'default',
            data: {
              class: constructor.name,
              method: propertyName,
            },
          });
        }

        // Wrap in transaction if tracing is enabled
        if (options?.trace) {
          return Sentry.startSpan(
            {
              name: propertyName,
              op: `${constructor.name}.${propertyName}`,
              attributes: {
                class: constructor.name,
                method: propertyName,
              },
            },
            async () => {
              try {
                return await originalMethod.apply(this, args);
              } catch (error) {
                client.captureException(error, {
                  extra: {
                    class: constructor.name,
                    method: propertyName,
                  },
                });
                throw error;
              }
            },
          );
        }

        // Just capture exceptions
        try {
          return await originalMethod.apply(this, args);
        } catch (error) {
          client.captureException(error, {
            extra: {
              class: constructor.name,
              method: propertyName,
            },
          });
          throw error;
        }
      };

      Object.defineProperty(prototype, propertyName, descriptor);
    }

    return constructor;
  };
}
