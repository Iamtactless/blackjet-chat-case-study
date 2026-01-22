import { NestLogger } from '@blackjet/logger';
import { INestApplication } from '@nestjs/common';

// Update the module type to `any` to handle hot reload
// Ref: https://docs.nestjs.com/recipes/hot-reload#hot-module-replacement
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const module: any;

// Store signal handlers so we can remove them during hot reload
const signalHandlers: Map<string, NodeJS.SignalsListener> = new Map();
let exceptionHandlers: {
  uncaughtException?: (error: Error) => void;
  unhandledRejection?: (reason: unknown) => void;
} = {};

export function setupGracefulShutdown(
  app: INestApplication,
  logger: NestLogger,
  isDocsServer?: boolean,
): void {
  const serverType = isDocsServer ? 'Redoc server' : 'Application';
  const isDevelopment = process.env.NODE_ENV !== 'production';

  const shutdown = async (signal: string, isHmr = false) => {
    logger.log(`${signal} received. Starting graceful shutdown...`);

    try {
      // Remove all handlers to prevent duplicate shutdowns
      cleanupShutdownHandlers(logger);

      // Close the NestJS application
      // This will trigger onModuleDestroy lifecycle hooks
      await app.close();

      logger.log(`${serverType} shutdown completed successfully`);

      // Only exit process if not in HMR mode
      // In HMR, webpack will restart the app automatically
      if (!isHmr) {
        process.exit(0);
      }
    } catch (error) {
      logger.error(
        `Error during ${serverType} shutdown`,
        error instanceof Error ? error.message : String(error),
      );

      if (!isHmr) {
        process.exit(1);
      }
    }
  };

  // Create and store signal handlers
  const sigtermHandler: NodeJS.SignalsListener = () =>
    void shutdown('SIGTERM', false);
  const sigintHandler: NodeJS.SignalsListener = () =>
    void shutdown('SIGINT', false);

  signalHandlers.set('SIGTERM', sigtermHandler);
  signalHandlers.set('SIGINT', sigintHandler);

  process.on('SIGTERM', sigtermHandler);
  process.on('SIGINT', sigintHandler);

  // Create and store exception handlers
  const uncaughtExceptionHandler = (error: Error) => {
    logger.error('Uncaught Exception', error.message, { error });
    void shutdown('UNCAUGHT_EXCEPTION', false);
  };

  const unhandledRejectionHandler = (reason: unknown) => {
    logger.error(
      'Unhandled Rejection',
      reason instanceof Error ? reason.message : String(reason),
    );
    void shutdown('UNHANDLED_REJECTION', false);
  };

  exceptionHandlers.uncaughtException = uncaughtExceptionHandler;
  exceptionHandlers.unhandledRejection = unhandledRejectionHandler;

  // Attach exception handlers in all environments
  process.on('uncaughtException', uncaughtExceptionHandler);
  process.on('unhandledRejection', unhandledRejectionHandler);

  // In development with HMR, also cleanup on hot disposal
  if (isDevelopment && typeof module !== 'undefined' && module.hot) {
    module.hot.dispose(() => {
      logger.log('Hot reload cleanup - removing shutdown handlers...');
      cleanupShutdownHandlers(logger);
    });
  }
}

function cleanupShutdownHandlers(logger?: NestLogger): void {
  // Remove signal handlers
  signalHandlers.forEach((handler, signal) => {
    process.removeListener(signal as NodeJS.Signals, handler);
  });
  signalHandlers.clear();

  // Remove exception handlers
  if (exceptionHandlers.uncaughtException) {
    process.removeListener(
      'uncaughtException',
      exceptionHandlers.uncaughtException,
    );
  }
  if (exceptionHandlers.unhandledRejection) {
    process.removeListener(
      'unhandledRejection',
      exceptionHandlers.unhandledRejection,
    );
  }
  exceptionHandlers = {};

  if (logger) {
    logger.log('Shutdown handlers cleaned up');
  }
}
