import { Logger } from '@blackjet/logger';
import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { WsException } from '@nestjs/websockets';
import { Socket } from 'socket.io';

import { MultiAuthService } from '../../application/multi-auth.service';
import { AuthGuardOptions } from '../../domain/auth.interface';

import { AUTH_OPTIONS_KEY, IS_PUBLIC_KEY } from './decorators';

@Injectable()
export class MultiWebSocketAuthGuard implements CanActivate {
  private readonly logger = new Logger(MultiWebSocketAuthGuard.name);

  constructor(
    private readonly authService: MultiAuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    // Check if event is public
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);

    if (isPublic) {
      return true;
    }

    // Get auth options
    const authOptions =
      this.reflector.getAllAndOverride<AuthGuardOptions>(AUTH_OPTIONS_KEY, [
        context.getHandler(),
        context.getClass(),
      ]) || {};

    try {
      const client: Socket = context.switchToWs().getClient();
      const token = this.extractTokenFromSocket(client);

      // Check for public user authentication
      const publicAuthData = this.extractPublicAuthData(client);

      this.logger.debug('Authentication attempt details', {
        socketId: client.id,
        hasToken: !!token,
        publicAuthData,
        authOptions,
        handshakeAuth: client.handshake.auth,
        handshakeHeaders: {
          'x-public-auth': client.handshake.headers['x-public-auth'],
          'x-identifier': client.handshake.headers['x-identifier'],
          'public-auth': client.handshake.headers['public-auth'],
          identifier: client.handshake.headers['identifier'],
        },
      });

      // Check if public authentication is attempted but identifier is missing
      if (publicAuthData?.public && !publicAuthData.identifier && !token) {
        throw new WsException(
          'Public user identifier is required. Please provide an identifier when using public authentication.',
        );
      }

      // Handle public user (no token required)
      if (publicAuthData?.public && publicAuthData.identifier && !token) {
        // Validate that public auth is allowed for this endpoint
        if (
          authOptions.authType &&
          authOptions.authType !== 'any' &&
          authOptions.authType !== 'public'
        ) {
          throw new WsException(`This event requires ${authOptions.authType} authentication`);
        }

        // Set public user data
        client.data.authType = 'public';
        client.data.user = {
          id: publicAuthData.identifier,
          type: 'public',
          name: 'Public User',
        };

        this.logger.debug('Public user authenticated', {
          identifier: publicAuthData.identifier,
          socketId: client.id,
        });

        return true;
      }

      // Handle token-based authentication
      if (!token) {
        throw new WsException('Missing authentication token');
      }

      const expectedType = authOptions.authType === 'any' ? undefined : authOptions.authType;
      const user = await this.authService.authenticate(token, expectedType);

      // Validate auth type
      if (
        authOptions.authType &&
        authOptions.authType !== 'any' &&
        user.type !== authOptions.authType
      ) {
        throw new WsException(`This event requires ${authOptions.authType} authentication`);
      }

      // Validate roles
      if (authOptions.roles && authOptions.roles.length > 0) {
        const hasRole = user.roles?.some(role => authOptions.roles!.includes(role));
        if (!hasRole) {
          throw new WsException(
            `Insufficient role. Required roles: ${authOptions.roles.join(', ')}`,
          );
        }
      }

      // Attach user to socket data
      client.data.user = user;
      client.data.authType = user.type;

      if (user.sessionId) {
        client.data.sessionId = user.sessionId;
      }

      this.logger.debug('WebSocket client authenticated', {
        userId: user.id,
        authType: user.type,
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

  private extractPublicAuthData(client: Socket): { identifier: string; public: boolean } | null {
    // First, check auth object for public user data (Socket.IO standard way)
    const auth = client.handshake.auth;
    if (auth?.public === true) {
      return {
        identifier: auth.identifier || '',
        public: auth.public,
      };
    }

    // Then check headers (works for Postman and other HTTP clients)
    const headers = client.handshake.headers;
    const headerAuth = {
      public: (headers['x-public-auth'] || headers['public-auth']) === 'true',
      identifier: (headers['x-identifier'] || headers['identifier']) as string,
    };

    // Return data if public flag is set, even if identifier is missing (will be validated in canActivate)
    if (headerAuth.public === true) {
      return {
        identifier: headerAuth.identifier || '',
        public: headerAuth.public,
      };
    }

    return null;
  }
}
