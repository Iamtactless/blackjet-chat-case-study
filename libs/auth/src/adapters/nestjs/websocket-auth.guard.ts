import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';
import { Logger } from '@blackjet/logger';

import { AuthService } from '../../application/auth.service';

@Injectable()
export class WebSocketAuthGuard implements CanActivate {
  private readonly logger = new Logger(WebSocketAuthGuard.name);

  constructor(private readonly authService: AuthService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    try {
      const client: Socket = context.switchToWs().getClient();
      const token = this.extractTokenFromSocket(client);

      if (!token) {
        throw new WsException('Missing authentication token');
      }

      const user = await this.authService.authenticate(token);

      // Attach user to socket data
      client.data.user = user;

      if (user.sessionId) {
        client.data.sessionId = user.sessionId;
      }

      this.logger.debug('WebSocket client authenticated', {
        userId: user.id,
        socketId: client.id,
      });

      return true;
    } catch (error) {
      this.logger.error('WebSocket authentication failed', { error });
      throw new WsException(error instanceof Error ? error.message : 'Authentication failed');
    }
  }

  private extractTokenFromSocket(client: Socket): string | undefined {
    // Try auth object first (socket.io standard)
    if (client.handshake.auth?.token) {
      return client.handshake.auth.token;
    }

    // Try query parameters
    if (client.handshake.query?.token) {
      return client.handshake.query.token as string;
    }

    // Try authorization header
    const authHeader = client.handshake.headers.authorization;
    if (authHeader) {
      return this.authService.extractTokenFromHeader(authHeader);
    }

    return undefined;
  }
}
