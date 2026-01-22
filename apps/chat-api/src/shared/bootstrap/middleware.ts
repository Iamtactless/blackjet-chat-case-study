import { LoggingContextMiddleware } from '@blackjet/logger';
import { INestApplication } from '@nestjs/common';
import compression from 'compression';
import { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';

import { ConfigService } from '~/shared/config/config.service';

export function applyCommonMiddleware(
  app: INestApplication,
  configService: ConfigService,
): void {
  const requestLogger = new LoggingContextMiddleware('RequestLogger');
  app.use((req: Request, res: Response, next: NextFunction) =>
    requestLogger.use(req, res, next),
  );

  app.use(helmet());

  if (configService.get('CORS_ENABLED')) {
    const corsOrigins = configService.get('CORS_ORIGIN');
    let origin: string | string[] | boolean = false;

    if (corsOrigins) {
      const originsArray = corsOrigins.split(',').map((o: string) => o.trim());
      origin = originsArray.length === 1 ? originsArray[0] : originsArray;
    }

    app.enableCors({
      origin,
      methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
      credentials: true,
    });
  }

  app.use(compression());
}
