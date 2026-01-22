import { generateUUID } from '@blackjet/uuid';
import { Injectable, NestMiddleware } from '@nestjs/common';
import { NextFunction, Request, Response } from 'express';

import { beginLogScope } from '../log-context';
import { Logger } from '../logger';

/**
 * NestJS middleware that establishes a logging context for each request
 */
@Injectable()
export class LoggingContextMiddleware implements NestMiddleware {
  private readonly logger: Logger;

  constructor(serviceName: string = 'NestApplication') {
    this.logger = new Logger(serviceName);
  }

  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = (req.headers['x-request-id'] as string) || generateUUID();
    const containerId = process.env.HOSTNAME || 'local';

    res.setHeader('x-request-id', requestId);

    const requestContext = {
      method: req.method,
      url: req.originalUrl || req.url,
      ip: req.ip || req.socket.remoteAddress,
      userAgent: req.headers['user-agent'],
    };

    this.logger.http(
      `Incoming request: ${req.method} ${req.originalUrl || req.url}`,
      requestContext,
    );

    const startTime = Date.now();

    res.on('finish', () => {
      const responseTime = Date.now() - startTime;

      this.logger.http(
        `Request completed: ${req.method} ${req.originalUrl || req.url} - ${res.statusCode}`,
        {
          ...requestContext,
          statusCode: res.statusCode,
          responseTime: `${responseTime}ms`,
        },
      );
    });

    beginLogScope(requestId, containerId, requestContext, () => next());
  }
}
