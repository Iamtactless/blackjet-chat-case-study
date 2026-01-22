import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  GATEWAY_NAMESPACE,
  SESSION_PARTICIPANT_STATUS,
} from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionRoomService } from '~/modules/chat/infrastructure/services/session-room.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class UserDisconnectionUseCase {
  private readonly logger = new Logger(UserDisconnectionUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly presenceService: PresenceService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly sessionRoomService: SessionRoomService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Handle user disconnection logic
   * Flows:
   * - Update the session participant last seen and session last activity
   * - Set user presence to offline
   * - Track user leave event for chat history
   * - Leave all rooms: users, session
   * - Send to admin user status changed event
   */
  async execute(
    socketId: string,
    userId: string,
    userType: UserType,
    reason?: string,
  ): Promise<void> {
    this.logger.info('Start handling user disconnection', {
      socketId,
      userId,
      reason,
    });

    // Get current presence
    const presence = await this.presenceService.getUserPresence(
      userId,
      userType,
    );
    if (!presence) {
      this.logger.warn(`No presence found for disconnected user`, { userId });
      return;
    }

    this.logger.debug(`Disconnected user presence`, { presence });

    await this.transactionManager.execute(undefined, async (tx) => {
      await this.presenceService.setUserOffline(userId, presence.userType, tx);

      this.logger.debug(`Set user presence to offline`, {
        userId,
        userType: presence.userType,
      });

      if (presence.sessionId) {
        await this.sessionEventTrackingService.trackUserLeft(
          {
            sessionId: presence.sessionId,
            userId,
            userName: presence.name,
            actorType: presence.userType,
            reason,
            metadata: {
              socketId,
            },
          },
          tx,
        );

        const eventPayload = {
          userId,
          userName: presence.name,
          userType: presence.userType,
          sessionId: presence.sessionId,
          status: SESSION_PARTICIPANT_STATUS.OFFLINE,
          previousStatus: presence.status,
        };

        await this.userEmitEventService.userStatusChanged(eventPayload);

        await this.adminEmitEventService.broadcastSessionListUpdate(
          presence.sessionId,
          SESSION_LIST_UPDATE_TYPE.USER_PRESENCE_CHANGED,
          {
            ...eventPayload,
            trigger: 'disconnect',
            isPublicUser: presence.userType === 'public',
          },
        );

        await this.sessionRoomService.leaveSessionRoom(
          presence.sessionId,
          userId,
          GATEWAY_NAMESPACE.USER,
        );
      }
    });

    this.logger.info(`Completed user disconnection handling`, {
      userId,
      sessionId: presence.sessionId,
      userType: presence.userType,
    });
  }
}
