import { Logger } from '@blackjet/logger';
import { Socket } from 'socket.io';

import { AuthService } from '../../application/auth.service';
import { TokenService } from '../../application/token.service';
import { AuthConfig } from '../../domain/auth.interface';

export interface AuthenticatedSocket extends Socket {
  user?: {
    id: string;
    email?: string;
    tokenId?: string;
    sessionId?: string;
  };
  sessionId?: string;
  data: {
    user?: {
      id: string;
      email?: string;
      tokenId?: string;
      sessionId?: string;
    };
    sessionId?: string;
  };
}

export function createWebSocketAuthMiddleware(config: AuthConfig) {
  const logger = new Logger('WebSocketAuthMiddleware');
  const tokenService = new TokenService(config);
  const authService = new AuthService(tokenService);

  return async (socket: AuthenticatedSocket, next: (err?: Error) => void) => {
    try {
      const token = extractTokenFromSocket(socket, authService);

      if (!token) {
        return next(new Error('Missing authentication token'));
      }

      const user = await authService.authenticate(token);

      // Attach user to socket
      socket.user = user;
      socket.data.user = user;

      if (user.sessionId) {
        socket.sessionId = user.sessionId;
        socket.data.sessionId = user.sessionId;
      }

      logger.debug('WebSocket client authenticated', {
        userId: user.id,
        socketId: socket.id,
      });

      next();
    } catch (error) {
      logger.error('WebSocket authentication failed', {
        error,
        socketId: socket.id,
      });

      next(error instanceof Error ? error : new Error('Authentication failed'));
    }
  };
}

function extractTokenFromSocket(socket: Socket, authService: AuthService): string | undefined {
  // Try auth object first (socket.io standard)
  if (socket.handshake.auth?.token) {
    return socket.handshake.auth.token;
  }

  // Try query parameters
  if (socket.handshake.query?.token) {
    return socket.handshake.query.token as string;
  }

  // Try authorization header
  const authHeader = socket.handshake.headers.authorization;
  if (authHeader) {
    return authService.extractTokenFromHeader(authHeader);
  }

  return undefined;
}
