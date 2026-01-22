import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class SessionRoomService {
  private readonly logger = new Logger(SessionRoomService.name);
  private readonly ROOM_PREFIX = 'session:';

  constructor(private readonly socketStateService: SocketStateService) {}

  async joinSessionRoom(
    sessionId: string,
    userId: string,
    namespace?: string,
  ): Promise<number> {
    const roomName = this.formatSessionRoom(sessionId);
    const sockets = this.socketStateService.get(userId);

    if (sockets.length === 0) {
      this.logger.warn('No sockets found for user to join session room', {
        userId,
        sessionId,
      });
      return 0;
    }

    let joinedCount = 0;
    for (const socket of sockets) {
      if (namespace && socket.nsp.name !== namespace) {
        continue;
      }

      await socket.join(roomName);
      joinedCount++;

      this.logger.debug('Socket joined session room', {
        socketId: socket.id,
        userId,
        sessionId,
        roomName,
        namespace: socket.nsp.name,
      });
    }

    this.logger.info('User joined session room', {
      userId,
      sessionId,
      roomName,
      socketsJoined: joinedCount,
    });

    return joinedCount;
  }

  async joinSessionRooms(
    sessionIds: string[],
    userId: string,
    namespace?: string,
  ): Promise<number> {
    let totalJoined = 0;
    for (const sessionId of sessionIds) {
      totalJoined += await this.joinSessionRoom(sessionId, userId, namespace);
    }
    return totalJoined;
  }

  async leaveSessionRoom(
    sessionId: string,
    userId: string,
    namespace?: string,
  ): Promise<number> {
    const roomName = this.formatSessionRoom(sessionId);
    const sockets = this.socketStateService.get(userId);

    if (sockets.length === 0) {
      this.logger.warn('No sockets found for user to leave session room', {
        userId,
        sessionId,
      });
      return 0;
    }

    let leftCount = 0;
    for (const socket of sockets) {
      if (namespace && socket.nsp.name !== namespace) {
        continue;
      }

      await socket.leave(roomName);
      leftCount++;

      this.logger.debug('Socket left session room', {
        socketId: socket.id,
        userId,
        sessionId,
        roomName,
        namespace: socket.nsp.name,
      });
    }

    this.logger.info('User left session room', {
      userId,
      sessionId,
      roomName,
      socketsLeft: leftCount,
    });

    return leftCount;
  }

  async leaveSessionRooms(
    sessionIds: string[],
    userId: string,
    namespace?: string,
  ): Promise<number> {
    let totalLeft = 0;
    for (const sessionId of sessionIds) {
      totalLeft += await this.leaveSessionRoom(sessionId, userId, namespace);
    }
    return totalLeft;
  }

  getSessionRoomMembers(sessionId: string): Set<string> {
    const roomName = this.formatSessionRoom(sessionId);
    const allSockets = this.socketStateService.getAll();
    const members = new Set<string>();

    for (const socket of allSockets) {
      const rooms = Array.from(socket.rooms);
      if (rooms.includes(roomName)) {
        members.add(socket.id);
      }
    }

    this.logger.debug('Retrieved session room members', {
      sessionId,
      roomName,
      memberCount: members.size,
    });

    return members;
  }

  isUserInSessionRoom(sessionId: string, userId: string): boolean {
    const roomName = this.formatSessionRoom(sessionId);
    const sockets = this.socketStateService.get(userId);

    for (const socket of sockets) {
      if (socket.rooms.has(roomName)) {
        return true;
      }
    }

    return false;
  }

  getUserSessionRooms(userId: string): string[] {
    const sockets = this.socketStateService.get(userId);
    const sessionIds = new Set<string>();

    for (const socket of sockets) {
      for (const room of socket.rooms) {
        if (room.startsWith(this.ROOM_PREFIX)) {
          const sessionId = room.replace(this.ROOM_PREFIX, '');
          sessionIds.add(sessionId);
        }
      }
    }

    return Array.from(sessionIds);
  }

  formatSessionRoom(sessionId: string): string {
    if (sessionId.startsWith(this.ROOM_PREFIX)) {
      return sessionId;
    }
    return `${this.ROOM_PREFIX}${sessionId}`;
  }

  extractSessionId(roomName: string): string {
    return roomName.replace(this.ROOM_PREFIX, '');
  }
}
