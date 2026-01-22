import { Logger } from '@blackjet/logger';
import {
  OnGatewayConnection,
  OnGatewayDisconnect,
  OnGatewayInit,
  WebSocketServer,
} from '@nestjs/websockets';
import { Namespace, Server } from 'socket.io';
import { OnModuleDestroy } from '@nestjs/common';

import { ShutdownService } from '../../infrastructure/services/shutdown.service';
import { SHUTDOWN_EVENT } from '../../domain/constants/event.constants';

import { RedisPropagatorService } from '~/shared/infrastructure/redis-propagator/redis-propagator.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

export interface ChatGatewayInterface {
  handleConnection(client: AuthenticatedSocket): Promise<void>;
  handleDisconnect(client: AuthenticatedSocket): Promise<void>;
}

export abstract class BaseChatGateway
  implements
    OnGatewayInit,
    OnGatewayConnection,
    OnGatewayDisconnect,
    ChatGatewayInterface,
    OnModuleDestroy
{
  @WebSocketServer()
  server: Namespace;
  protected rootServer: Server;

  protected readonly logger: Logger;
  protected abstract readonly namespace: string;
  protected abstract readonly userType: 'user' | 'admin';

  constructor(
    protected readonly redisPropagator: RedisPropagatorService,
    protected readonly shutdownService: ShutdownService,
  ) {
    this.logger = new Logger(this.constructor.name);
  }

  afterInit(server: Server | Namespace): void {
    // Handle both Server and Namespace types (from your debugging findings)
    if ('server' in server) {
      // It's a Namespace
      this.server = server;
      this.rootServer = server.server;

      this.logger.info('Identified as Namespace', {
        namespaceName: this.server.name,
        hasRootServer: !!this.rootServer,
      });
    } else {
      // It's a Server - create/get the namespace
      this.server = server.of(this.namespace);
      this.rootServer = server;

      this.logger.info('Identified as Server, creating namespace', {
        namespaceName: this.server.name,
        namespace: this.namespace,
      });
    }

    this.redisPropagator.registerNamespace(this.namespace, server);
    this.logger.info(
      `WebSocket gateway initialized for namespace: ${this.namespace}`,
    );
  }

  async onModuleDestroy(): Promise<void> {
    const isDevelopment = process.env.NODE_ENV !== 'production';

    this.logger.info(
      `Starting graceful shutdown for namespace: ${this.namespace}`,
    );

    try {
      const connectedSockets = await this.server.fetchSockets();
      if (connectedSockets.length > 0) {
        this.logger.info(
          `Found ${connectedSockets.length} connected clients in namespace ${this.namespace}`,
        );

        this.server.emit(SHUTDOWN_EVENT, {
          message: 'Server is shutting down',
          reason: isDevelopment ? 'hot_reload' : 'maintenance',
          timestamp: new Date().toISOString(),
        });

        this.logger.info('Shutdown notification sent to all clients');

        await new Promise((resolve) =>
          setTimeout(resolve, isDevelopment ? 100 : 500),
        );

        this.logger.info('Disconnecting all clients...');
        for (const socket of connectedSockets) {
          try {
            socket.disconnect(true);
          } catch (error) {
            this.logger.error(`Failed to disconnect socket ${socket.id}`, {
              error,
            });
          }
        }

        await new Promise((resolve) =>
          setTimeout(resolve, isDevelopment ? 200 : 1500),
        );

        this.logger.info('All clients disconnected');
      } else {
        this.logger.info('No connected clients to disconnect');
      }

      this.logger.info('Running final cleanup...');
      await this.shutdownService.handleShutdown();

      if (this.server.adapter) {
        await this.server.adapter.close();
        this.logger.debug('Namespace adapter closed');
      }

      this.redisPropagator.unregisterNamespace(this.namespace);

      this.logger.info(
        `WebSocket gateway destroyed successfully for namespace: ${this.namespace}`,
      );
    } catch (error) {
      this.logger.error(
        `Error during gateway shutdown for namespace: ${this.namespace}`,
        {
          error,
        },
      );
      // Don't throw - allow other cleanup to continue
    }
  }

  async handleConnection(client: AuthenticatedSocket): Promise<void> {
    try {
      this.logger.info(`Client connected: ${client.id}`);

      // Listen for disconnection reason
      client.on('disconnecting', (reason: string) => {
        this.logger.debug(`Client ${client.id} is disconnecting`, { reason });
        client.data.disconnectReason = reason;
      });

      // Handle specific connection logic
      await this.onClientConnect(client);

      client.emit('connected', {
        userId: client.data?.user?.id,
        socketId: client.id,
      });
    } catch (error) {
      this.logger.error(`Connection error for ${client.id}:`, { error });
      client.disconnect();
      throw error;
    }
  }

  async handleDisconnect(client: AuthenticatedSocket): Promise<void> {
    try {
      const reason = client.data?.disconnectReason ?? 'unknown';

      this.logger.info(`Client disconnected: ${client.id}`, {
        reason,
      });

      await this.onClientDisconnect(client, reason);
    } catch (error) {
      this.logger.error(`Disconnection error for ${client.id}:`, { error });
    }
  }

  // Abstract methods to be implemented by specific gateways
  protected abstract onClientConnect(
    client: AuthenticatedSocket,
  ): Promise<void>;
  protected abstract onClientDisconnect(
    client: AuthenticatedSocket,
    reason?: string,
  ): Promise<void>;

  // Helper method to join rooms
  protected async joinRoom(
    client: AuthenticatedSocket,
    room: string,
  ): Promise<void> {
    await client.join(room);
    this.logger.debug(`Client ${client.id} joined room: ${room}`);
  }

  // Helper method to leave rooms
  protected async leaveRoom(
    client: AuthenticatedSocket,
    room: string,
  ): Promise<void> {
    await client.leave(room);
    this.logger.debug(`Client ${client.id} left room: ${room}`);
  }
}
