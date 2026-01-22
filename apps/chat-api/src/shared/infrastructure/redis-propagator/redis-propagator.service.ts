import { Injectable, OnModuleInit } from '@nestjs/common';
import { tap } from 'rxjs/operators';
import { Namespace, Server } from 'socket.io';

import { RedisSocketEventEmitDTO } from './dto/socket-event-emit.dto';
import { RedisSocketEventSendDTO } from './dto/socket-event-send.dto';

import {
  REDIS_SOCKET_EVENT_EMIT_ALL_NAME,
  REDIS_SOCKET_EVENT_EMIT_AUTHENTICATED_NAME,
  REDIS_SOCKET_EVENT_SEND_NAME,
} from '~/shared/infrastructure/redis-propagator/redis-propagator.constants';
import { RedisService } from '~/shared/infrastructure/redis/redis.service';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class RedisPropagatorService implements OnModuleInit {
  private socketServer: Server;
  private namespaceServers: Map<string, Server | Namespace> = new Map();

  public constructor(
    private readonly socketStateService: SocketStateService,
    private readonly redisService: RedisService,
  ) {}

  onModuleInit(): void {
    // Subscribe to Redis events after Redis client is initialized
    this.redisService
      .fromEvent(REDIS_SOCKET_EVENT_SEND_NAME)
      .pipe(tap(this.consumeSendEvent))
      .subscribe();

    this.redisService
      .fromEvent(REDIS_SOCKET_EVENT_EMIT_ALL_NAME)
      .pipe(tap(this.consumeEmitToAllEvent))
      .subscribe();

    this.redisService
      .fromEvent(REDIS_SOCKET_EVENT_EMIT_AUTHENTICATED_NAME)
      .pipe(tap(this.consumeEmitToAuthenticatedEvent))
      .subscribe();
  }

  public injectSocketServer(server: Server): RedisPropagatorService {
    this.socketServer = server;

    return this;
  }

  public registerNamespace(
    namespace: string,
    server: Server | Namespace,
  ): void {
    this.namespaceServers.set(namespace, server);
  }

  unregisterNamespace(namespaceName: string): void {
    this.namespaceServers.delete(namespaceName);
  }

  private consumeSendEvent = (eventInfo: RedisSocketEventSendDTO): void => {
    const { userId, event, data, socketId } = eventInfo;

    return this.socketStateService
      .get(userId)
      .filter((socket) => socket.id !== socketId)
      .forEach((socket) => socket.emit(event, data));
  };

  private consumeEmitToAllEvent = (
    eventInfo: RedisSocketEventEmitDTO,
  ): void => {
    const {
      event,
      data,
      namespace,
      targetSocketIds,
      targetRoom,
      excludeSocketIds,
    } = eventInfo;

    // Get the target server (either specific namespace or default)
    let server: Server | Namespace;
    if (namespace && namespace !== '/') {
      // Try to get registered namespace server first
      server =
        this.namespaceServers.get(namespace) || this.socketServer.of(namespace);
    } else {
      server = this.socketServer;
    }

    // Send to specific socket IDs
    if (targetSocketIds && targetSocketIds.length > 0) {
      targetSocketIds.forEach((socketId) => {
        if (!excludeSocketIds?.includes(socketId)) {
          server.to(socketId).emit(event, data);
        }
      });
      return;
    }

    // Send to a specific room
    if (targetRoom) {
      const emitter = server.to(targetRoom);
      if (excludeSocketIds && excludeSocketIds.length > 0) {
        excludeSocketIds.forEach((socketId) => {
          emitter.except(socketId);
        });
      }
      emitter.emit(event, data);
      return;
    }

    // Broadcast to entire namespace
    if (excludeSocketIds && excludeSocketIds.length > 0) {
      const emitter = server.except(excludeSocketIds);
      emitter.emit(event, data);
    } else {
      server.emit(event, data);
    }
  };

  private consumeEmitToAuthenticatedEvent = (
    eventInfo: RedisSocketEventEmitDTO,
  ): void => {
    const { event, data } = eventInfo;

    return this.socketStateService
      .getAll()
      .forEach((socket) => socket.emit(event, data));
  };

  public async propagateEvent(
    eventInfo: RedisSocketEventSendDTO,
  ): Promise<boolean> {
    if (!eventInfo.userId) {
      return false;
    }

    await this.redisService.publish(REDIS_SOCKET_EVENT_SEND_NAME, eventInfo);
    return true;
  }

  public async emitToAuthenticated(
    eventInfo: RedisSocketEventEmitDTO,
  ): Promise<boolean> {
    await this.redisService.publish(
      REDIS_SOCKET_EVENT_EMIT_AUTHENTICATED_NAME,
      eventInfo,
    );
    return true;
  }

  public async emitToAll(eventInfo: RedisSocketEventEmitDTO): Promise<boolean> {
    await this.redisService.publish(
      REDIS_SOCKET_EVENT_EMIT_ALL_NAME,
      eventInfo,
    );
    return true;
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  public async emitToSockets(
    event: string,
    data: unknown,
    targetSocketIds: string[],
    namespace?: string,
    excludeSocketIds?: string[],
  ): Promise<boolean> {
    return await this.emitToAll({
      event,
      data,
      namespace,
      targetSocketIds,
      excludeSocketIds,
    });
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  public async emitToRoom(
    event: string,
    data: unknown,
    targetRoom: string,
    namespace?: string,
    excludeSocketIds?: string[],
  ): Promise<boolean> {
    return await this.emitToAll({
      event,
      data,
      namespace,
      targetRoom,
      excludeSocketIds,
    });
  }

  public async emitToNamespace(
    event: string,
    data: unknown,
    namespace?: string,
    excludeSocketIds?: string[],
  ): Promise<boolean> {
    return await this.emitToAll({
      event,
      data,
      namespace,
      excludeSocketIds,
    });
  }
}
