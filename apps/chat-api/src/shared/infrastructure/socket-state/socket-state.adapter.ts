import { AuthUser } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { INestApplicationContext, WebSocketAdapter } from '@nestjs/common';
import { IoAdapter } from '@nestjs/platform-socket.io';
import socketio from 'socket.io';

import { SocketStateService } from './socket-state.service';

import { ConfigService } from '~/shared/config/config.service';
import { RedisPropagatorService } from '~/shared/infrastructure/redis-propagator/redis-propagator.service';

export interface AuthenticatedSocket extends socketio.Socket {
  data: {
    user: AuthUser;
    isTracked?: boolean;
    disconnectReason?: string;
  };
}

export class SocketStateAdapter extends IoAdapter implements WebSocketAdapter {
  private readonly logger = new Logger(SocketStateAdapter.name);
  private static serverInstance: socketio.Server | null = null;
  private static namespacesLogged = false;
  private static boundNamespaces = new Set<string>();

  public constructor(
    private readonly app: INestApplicationContext,
    private readonly socketStateService: SocketStateService,
    private readonly redisPropagatorService: RedisPropagatorService,
    private readonly config: ConfigService,
  ) {
    super(app);
  }

  public createIOServer(
    port: number,
    options?: socketio.ServerOptions,
  ): socketio.Server | socketio.Namespace {
    // If server already exists, check if this is a namespace creation request
    if (SocketStateAdapter.serverInstance) {
      this.logger.debug('Server already exists');

      // If namespace option is provided, return the specific namespace
      if (options && 'namespace' in options && options.namespace) {
        const namespacePath = options.namespace as string;
        this.logger.info(`Creating/getting namespace: ${namespacePath}`);
        const namespace = SocketStateAdapter.serverInstance.of(namespacePath);
        return namespace;
      }

      // Otherwise return the existing server
      return SocketStateAdapter.serverInstance;
    }

    // Get the custom Socket.IO path from environment or use default
    const socketIOPath = this.config.get('SOCKET_IO_PATH') || '/socket.io';

    // Merge custom path with provided options
    const serverOptions: Partial<socketio.ServerOptions> = {
      ...options,
      path: socketIOPath,
      cors: {
        origin: this.config.get('CORS_ORIGIN') || '*',
        credentials: true,
        methods: ['GET', 'POST'],
        ...options?.cors,
      },
      // Allow both polling and websocket transports
      transports: ['polling', 'websocket'],
    };

    // Remove namespace from server options as it's not a valid Socket.IO server option
    if ('namespace' in serverOptions) {
      delete serverOptions.namespace;
    }

    const server = super.createIOServer(port, serverOptions);

    // Cache the server instance
    SocketStateAdapter.serverInstance = server;

    this.redisPropagatorService.injectSocketServer(server);

    this.logger.info(
      `Socket.IO server created with custom path: ${socketIOPath}`,
    );

    // Log all registered namespaces only once after all gateways are initialized
    if (!SocketStateAdapter.namespacesLogged) {
      setTimeout(() => {
        if (!SocketStateAdapter.namespacesLogged) {
          this.logAllNamespaces(server, socketIOPath);
          SocketStateAdapter.namespacesLogged = true;
        }
      }, 1000);
    }

    // eslint-disable-next-line @typescript-eslint/no-unsafe-return
    return server;
  }

  public bindClientConnect(
    server: socketio.Server | socketio.Namespace,
    callback: (socket: AuthenticatedSocket) => void,
  ): void {
    // Determine if we're binding to a namespace or the root server
    const isNamespace = this.isNamespace(server);
    const namespaceName = isNamespace ? server.name : '/';
    const serverType = isNamespace ? 'Namespace' : 'Server';

    // Check if we've already bound to this namespace
    if (SocketStateAdapter.boundNamespaces.has(namespaceName)) {
      this.logger.warn(
        `Already bound to ${serverType}: ${namespaceName}, skipping duplicate bind`,
      );
      return;
    }

    SocketStateAdapter.boundNamespaces.add(namespaceName);

    this.logger.info(
      `Binding connection handler to ${serverType}: ${namespaceName}`,
    );

    server.on('connection', (socket: AuthenticatedSocket) => {
      this.logger.info(
        `Socket connected via socket state adapter bind client connect`,
        {
          socketId: socket.id,
          namespace: socket.nsp.name,
          boundTo: namespaceName,
          serverType,
        },
      );

      // Setup disconnect handler
      socket.on('disconnect', () => {
        this.handleSocketDisconnect(socket);
        socket.removeAllListeners('disconnect');
      });

      // Call the gateway's handleConnection
      callback(socket);
    });
  }

  private isNamespace(
    server: socketio.Server | socketio.Namespace,
  ): server is socketio.Namespace {
    // A Namespace has a 'name' property, while the root Server doesn't
    return 'name' in server && typeof server.name === 'string';
  }

  private handleSocketDisconnect(socket: AuthenticatedSocket): void {
    const userId = socket.data?.user?.id;

    if (userId && socket.data.isTracked) {
      this.socketStateService.remove(userId, socket);

      this.logger.debug('Socket removed from state service', {
        socketId: socket.id,
        userId,
        namespace: socket.nsp.name,
      });
    }
  }

  private logAllNamespaces(
    server: socketio.Server,
    socketIOPath: string,
  ): void {
    const namespaces = Array.from(server._nsps.keys());

    this.logger.info('=== Registered Socket.IO Namespaces ===');
    this.logger.info(`Socket.IO Path: ${socketIOPath}`);
    this.logger.info(
      `Bound Namespaces: ${Array.from(SocketStateAdapter.boundNamespaces).join(
        ', ',
      )}`,
    );
    namespaces.forEach((namespace) => {
      this.logger.info(`  - ${namespace}`);
    });
    this.logger.info('=====================================');
  }
}
