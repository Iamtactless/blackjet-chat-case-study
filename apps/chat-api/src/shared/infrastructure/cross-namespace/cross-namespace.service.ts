import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { RedisPropagatorService } from '../redis-propagator/redis-propagator.service';

import { GATEWAY_NAMESPACE } from '~/modules/chat/domain/constants/chat.constants';

export interface EmitToSocketOptions {
  event: string;
  data: unknown;
  socketId: string;
  namespace?: string;
}

export interface EmitToSessionOptions {
  event: string;
  data: unknown;
  sessionId: string;
  excludeSocketIds?: string[];
  namespace?: string;
}

export interface EmitToAdminsOptions {
  event: string;
  data: unknown;
  excludeSocketIds?: string[];
  adminNamespace?: string;
}

@Injectable()
export class CrossNamespaceService {
  private readonly logger = new Logger(CrossNamespaceService.name);
  private readonly DEFAULT_ADMIN_NAMESPACE = GATEWAY_NAMESPACE.ADMIN;

  constructor(private readonly redisPropagator: RedisPropagatorService) {}

  async emitToSocket(options: EmitToSocketOptions): Promise<boolean> {
    const { event, data, socketId, namespace } = options;

    try {
      await this.redisPropagator.emitToSockets(
        event,
        data,
        [socketId],
        namespace,
      );

      this.logger.debug('Emitted to socket', { event, socketId, namespace });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to socket', { error, event, socketId });
      return false;
    }
  }

  async emitToSession(options: EmitToSessionOptions): Promise<boolean> {
    const { event, data, sessionId, excludeSocketIds, namespace } = options;

    try {
      // Sessions are typically rooms in Socket.IO
      // Format: session:{sessionId} or just the sessionId if you're already using that format
      const roomName = this.formatSessionRoom(sessionId);

      await this.redisPropagator.emitToRoom(
        event,
        data,
        roomName,
        namespace,
        excludeSocketIds,
      );

      this.logger.debug('Emitted to session', {
        event,
        sessionId,
        roomName,
        excludedSockets: excludeSocketIds?.length || 0,
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to session', {
        error,
        event,
        sessionId,
      });
      return false;
    }
  }

  async emitToAdmins(options: EmitToAdminsOptions): Promise<boolean> {
    const {
      event,
      data,
      excludeSocketIds,
      adminNamespace = this.DEFAULT_ADMIN_NAMESPACE,
    } = options;

    try {
      await this.redisPropagator.emitToNamespace(
        event,
        data,
        adminNamespace,
        excludeSocketIds,
      );

      this.logger.debug('Emitted to admins', {
        event,
        namespace: adminNamespace,
        excludedSockets: excludeSocketIds?.length || 0,
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to admins', { error, event });
      return false;
    }
  }

  /**
   * Emit to multiple sessions at once
   * Useful when you need to notify multiple sessions about a global event
   */
  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  async emitToMultipleSessions(
    event: string,
    data: unknown,
    sessionIds: string[],
    excludeSocketIds?: string[],
    namespace?: string,
  ): Promise<boolean> {
    try {
      const promises = sessionIds.map((sessionId) =>
        this.emitToSession({
          event,
          data,
          sessionId,
          excludeSocketIds,
          namespace,
        }),
      );

      await Promise.all(promises);
      this.logger.debug('Emitted to multiple sessions', {
        event,
        sessionCount: sessionIds.length,
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to multiple sessions', {
        error,
        event,
      });
      return false;
    }
  }

  /**
   * Emit to both a session and admins simultaneously
   * Useful for events that should be seen by both participants and admins
   */
  async emitToSessionAndAdmins(
    event: string,
    data: unknown,
    sessionId: string,
    options?: {
      excludeSocketIds?: string[];
      sessionNamespace?: string;
      adminNamespace?: string;
    },
  ): Promise<boolean> {
    try {
      await Promise.all([
        this.emitToSession({
          event,
          data,
          sessionId,
          excludeSocketIds: options?.excludeSocketIds,
          namespace: options?.sessionNamespace,
        }),
        this.emitToAdmins({
          event,
          data,
          excludeSocketIds: options?.excludeSocketIds,
          adminNamespace: options?.adminNamespace,
        }),
      ]);

      this.logger.debug('Emitted to session and admins', { event, sessionId });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to session and admins', {
        error,
        event,
      });
      return false;
    }
  }

  async emitToSessionAllNamespaces(params: {
    event: string;
    data: unknown;
    sessionId: string;
    excludeSocketIds?: string[];
  }): Promise<boolean> {
    const { event, data, sessionId, excludeSocketIds } = params;
    try {
      await Promise.all([
        this.emitToSession({
          event,
          data,
          sessionId,
          excludeSocketIds,
          namespace: GATEWAY_NAMESPACE.USER,
        }),
        this.emitToSession({
          event,
          data,
          sessionId,
          excludeSocketIds,
          namespace: GATEWAY_NAMESPACE.ADMIN,
        }),
      ]);

      this.logger.debug('Emitted to session in all namespaces', {
        event,
        sessionId,
        excludedSockets: excludeSocketIds?.length || 0,
      });
      return true;
    } catch (error) {
      this.logger.error('Failed to emit to session in all namespaces', {
        error,
        event,
        sessionId,
      });
      return false;
    }
  }

  formatSessionRoom(sessionId: string): string {
    // If your session IDs already include the prefix, return as-is
    if (sessionId.startsWith('session:')) {
      return sessionId;
    }
    // Otherwise, add the prefix
    return `session:${sessionId}`;
  }
}
