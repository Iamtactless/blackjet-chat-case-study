import { Injectable } from '@nestjs/common';
import { Logger } from '@blackjet/logger';

import { AuthenticatedSocket } from './socket-state.adapter';

@Injectable()
export class SocketStateService {
  private readonly logger = new Logger(SocketStateService.name);

  private socketsByUserId: Map<string, Set<AuthenticatedSocket>> = new Map();

  add(userId: string, socket: AuthenticatedSocket): void {
    if (!this.socketsByUserId.has(userId)) {
      this.socketsByUserId.set(userId, new Set());
    }

    this.socketsByUserId.get(userId)!.add(socket);

    // Mark as tracked
    socket.data.isTracked = true;
  }

  remove(userId: string, socket: AuthenticatedSocket): void {
    const sockets = this.socketsByUserId.get(userId);
    if (sockets) {
      sockets.delete(socket);
      if (sockets.size === 0) {
        this.socketsByUserId.delete(userId);
      }
    }

    // Unmark tracked flag
    if (socket.data) {
      socket.data.isTracked = false;
    }
  }

  get(userId: string): AuthenticatedSocket[] {
    return Array.from(this.socketsByUserId.get(userId) || []);
  }

  getAll(): AuthenticatedSocket[] {
    const all: AuthenticatedSocket[] = [];
    this.socketsByUserId.forEach((sockets) => {
      all.push(...Array.from(sockets));
    });
    return all;
  }

  getPrimarySocketId(userId: string): string | null {
    const sockets = this.socketsByUserId.get(userId);

    this.logger.debug('Active sockets by the user', {
      userId,
      socketIds: sockets ? Array.from(sockets).map((s) => s.id) : [],
      socketsExists: !!sockets,
      socketsSize: sockets?.size ?? 0,
    });

    if (!sockets || sockets.size === 0) {
      this.logger.warn('No active sockets by the user', {
        userId,
        socketsIsNull: sockets === null,
        socketsIsUndefined: sockets === undefined,
        socketsSize: sockets?.size,
      });
      return null;
    }

    // Return the first socket ID from the set
    const socketArray = Array.from(sockets);
    const firstSocket = socketArray[0];
    const socketId = firstSocket?.id ?? null;

    this.logger.debug('Returning primary socket ID', {
      userId,
      socketId,
      totalSockets: socketArray.length,
    });

    return socketId;
  }

  registerAuthenticatedSocket(socket: AuthenticatedSocket): void {
    const userId = socket.data?.user?.id;
    if (userId && !socket.data.isTracked) {
      this.add(userId, socket);
    }
  }
}
