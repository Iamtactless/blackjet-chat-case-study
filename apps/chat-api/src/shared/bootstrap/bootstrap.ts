import { LoggingContextMiddleware, NestLogger } from '@blackjet/logger';
import { setupSwagger, SwaggerOptions } from '@blackjet/swagger';
import { INestApplication } from '@nestjs/common';
import { NestFactory } from '@nestjs/core';
import compression from 'compression';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

import { initAdapters } from './adapter';
import { setupGracefulShutdown } from './shutdown';
import { applyCommonMiddleware } from './middleware';

import { AppModule } from '~/app.module';
import { ConfigService } from '~/shared/config/config.service';

// Update the module type to `any` to handle hot reload
// Ref: https://docs.nestjs.com/recipes/hot-reload#hot-module-replacement
// eslint-disable-next-line @typescript-eslint/no-explicit-any
declare const module: any;

export interface BootstrapOptions {
  isDocsServer?: boolean;
  swaggerOptions?: SwaggerOptions;
  globalPrefix?: string;
  enableSocketIO?: boolean;
}

/**
 * Reusable bootstrap function for both the main server and documentation server
 * @param options Bootstrap options
 * @returns
 */
export async function bootstrap(options: BootstrapOptions = {}): Promise<void> {
  // TODO: Setting this so that logger can use the correct DSN url to send logs to Sentry
  // We should formulate a better strategy for this across all services
  process.env.SENTRY_DSN = process.env.CHAT_SENTRY_DSN || '';
  const logger = new NestLogger('BootstrapLogger');

  try {
    const app = await NestFactory.create(AppModule, {
      logger,
    });

    const configService = app.get(ConfigService);
    const environment = configService.get('NODE_ENV');
    const appName = configService.get('APP_NAME');
    const isNotProduction = environment !== 'production';

    const port = options.isDocsServer
      ? configService.get('REDOC_PORT')
      : configService.get('PORT');

    // Apply global prefix only for main app (not docs)
    if (!options.isDocsServer && options.globalPrefix) {
      app.setGlobalPrefix(options.globalPrefix);
    }

    applyCommonMiddleware(app, configService);

    if (options.enableSocketIO) {
      initAdapters(app, configService);
    }

    if (options.isDocsServer && options.swaggerOptions) {
      await setupSwagger(app, options.swaggerOptions);
    }

    await app.listen(port);

    // Setup graceful shutdown for all environments
    // It will handle both production signals and HMR cleanup
    setupGracefulShutdown(app, logger, options.isDocsServer);

    if (options.isDocsServer) {
      logger.log(
        `🚀 ${appName}'s Redoc is running in ${environment} mode on port ${port}`,
      );
      logger.log(`Redoc is available at: ${await app.getUrl()}`);
    } else {
      logger.log(
        `🚀 ${appName} is running in ${environment} mode on port ${port}`,
      );
      logger.log(`Server is available at: ${await app.getUrl()}`);
    }

    // Enable HMR in development
    if (module.hot) {
      module.hot.accept();
      module.hot.dispose(async () => {
        logger.log('🔥 Hot module disposal triggered, closing app...');
        // In development, do a fast shutdown without waiting
        // Webpack will handle the restart timing
        if (isNotProduction) {
          // Fire and forget - don't await
          app
            .close()
            .then(() => {
              logger.log('✅ App closed successfully for HMR');
            })
            .catch((error) => {
              logger.error('Error closing app during HMR', error);
            });
        } else {
          // In production (shouldn't happen, but just in case)
          await app.close();
          logger.log('✅ App closed successfully');
        }
      });
    }
  } catch (error) {
    const typedError =
      error instanceof Error ? error : new Error(String(error));

    const errorMessage = options.isDocsServer
      ? 'Error starting redoc'
      : 'Error starting server';

    if (options.isDocsServer) {
      logger.error(errorMessage, undefined, {
        message: typedError.message,
      });
    } else {
      logger.error(errorMessage, typedError.message, {
        error: typedError,
      });
      console.log(errorMessage, typedError.message);
    }

    process.exit(1);
  }
}

export default bootstrap;
