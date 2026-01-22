import { NextFunction, Request, Response } from 'express';
import { Logger } from '@blackjet/logger';

import { AuthService } from '../../application/auth.service';
import { TokenService } from '../../application/token.service';
import { AuthConfig } from '../../domain/auth.interface';

export interface AuthRequest extends Request {
  user?: {
    id: string;
    email?: string;
    tokenId?: string;
    sessionId?: string;
  };
  sessionId?: string;
}

export function createAuthMiddleware(config: AuthConfig) {
  const logger = new Logger('AuthMiddleware');
  const tokenService = new TokenService(config);
  const authService = new AuthService(tokenService);

  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = authService.extractTokenFromHeader(req.headers.authorization);

      if (!token) {
        res.status(401).json({
          error: 'Missing authentication token',
          code: 'MISSING_TOKEN',
        });
        return;
      }

      const user = await authService.authenticate(token);
      req.user = user;

      if (user.sessionId) {
        req.sessionId = user.sessionId;
      }

      logger.debug('Request authenticated', {
        userId: user.id,
        path: req.path,
        method: req.method,
      });

      next();
    } catch (error) {
      logger.error('Authentication failed', {
        error,
        path: req.path,
        method: req.method,
      });

      res.status(401).json({
        error: error instanceof Error ? error.message : 'Authentication failed',
        code: 'AUTH_FAILED',
      });
    }
  };
}

export function createOptionalAuthMiddleware(config: AuthConfig) {
  const logger = new Logger('OptionalAuthMiddleware');
  const tokenService = new TokenService(config);
  const authService = new AuthService(tokenService);

  return async (req: AuthRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = authService.extractTokenFromHeader(req.headers.authorization);

      if (token) {
        const user = await authService.authenticate(token);
        req.user = user;

        if (user.sessionId) {
          req.sessionId = user.sessionId;
        }

        logger.debug('Optional auth: User authenticated', {
          userId: user.id,
          path: req.path,
        });
      }

      next();
    } catch (error) {
      logger.debug('Optional auth: Authentication failed, continuing', {
        error,
        path: req.path,
      });

      // Continue without authentication
      next();
    }
  };
}
