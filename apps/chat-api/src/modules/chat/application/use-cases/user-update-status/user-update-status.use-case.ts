import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  GATEWAY_NAMESPACE,
  SESSION_PARTICIPANT_STATUS,
} from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { NoAdminAvailableException } from '~/modules/chat/domain/exceptions/admin.exception';
import { UpdateUserStatusFailedException } from '~/modules/chat/domain/exceptions/presence.exception';
import { OutsideWorkingHoursException } from '~/modules/chat/domain/exceptions/session.exception';
import { AdminAvailabilityService } from '~/modules/chat/infrastructure/services/admin-availability.service';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import {
  PresenceService,
  PresenceStatus,
} from '~/modules/chat/infrastructure/services/presence.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SessionRoomService } from '~/modules/chat/infrastructure/services/session-room.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  UserUpdateStatusRequestDto,
  UserUpdateStatusResponseDto,
} from '~/modules/chat/presentation/dtos/user-update-status.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class UserUpdateStatusUseCase {
  private readonly logger = new Logger(UserUpdateStatusUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly transactionManager: TransactionManagerService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
    private readonly sessionRoomService: SessionRoomService,
    private readonly adminAvailabilityService: AdminAvailabilityService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Update user status
   * - If authenticated user online: update their presence
   * - If authenticated user offline: update their presence
   * - If public user online: run the public user initialize use case
   * - If public user offline: run the public user disconnection use case
   */
  async execute(
    payload: UserUpdateStatusRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<UserUpdateStatusResponseDto> {
    this.logger.info(
      `Updating user status for userId: ${userId}, userType: ${userType}`,
      {
        payload,
      },
    );

    await this.validationService.validateSession(payload.sessionId);

    // Get the current presence
    const presence = await this.presenceService.getUserPresence(
      userId,
      userType,
      false,
    );

    this.logger.info(
      `User presence for userId: ${userId}, userType: ${userType}`,
      {
        presence,
      },
    );

    const updatedPresenceStatus = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        let updatedPresenceStatus: PresenceStatus | null = presence;

        switch (payload.status) {
          case SESSION_PARTICIPANT_STATUS.ONLINE:
            updatedPresenceStatus = await this.presenceService.setUserOnline(
              {
                userId,
                userType,
                socketId,
                sessionId: payload.sessionId,
              },
              tx,
            );

            await this.sessionManagementService.checkOrCreateSessionForUser(
              {
                userId,
                socketId,
                userType,
              },
              tx,
            );

            if (userType === 'public') {
              await this.handlePublicUserOnline(socketId, userId, userType);
            }

            this.logger.info(
              `Set user online for userId: ${userId}, userType: ${userType}`,
            );
            break;
          case SESSION_PARTICIPANT_STATUS.IDLE:
            updatedPresenceStatus = await this.presenceService.setUserIdle(
              userId,
              userType,
              tx,
            );

            this.logger.info(
              `Set user idle for userId: ${userId}, userType: ${userType}`,
            );
            break;
          case SESSION_PARTICIPANT_STATUS.OFFLINE: {
            updatedPresenceStatus = await this.presenceService.setUserOffline(
              userId,
              userType,
              tx,
            );

            await this.sessionRoomService.leaveSessionRoom(
              payload.sessionId,
              userId,
              GATEWAY_NAMESPACE.USER,
            );

            this.logger.info(
              `Set user offline for userId: ${userId}, userType: ${userType}`,
            );
            break;
          }
          default:
            this.logger.warn(
              `Unknown status received: ${payload.status as string}`,
              {
                payload,
              },
            );
            break;
        }

        if (!updatedPresenceStatus) {
          this.logger.warn(`Failed to update presence status`, {
            userId,
            userType,
            payload,
          });
          throw new UpdateUserStatusFailedException();
        }

        return updatedPresenceStatus;
      },
    );

    const response: UserUpdateStatusResponseDto = {
      sessionId: payload.sessionId,
      userId,
      userType,
      userName: presence?.name ?? '',
      status: updatedPresenceStatus.status,
      previousStatus: presence?.status ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
    };

    this.logger.info(`User status updated successfully`, { response });

    await this.userEmitEventService.userStatusChanged(response);
    await this.adminEmitEventService.broadcastSessionListUpdate(
      payload.sessionId,
      SESSION_LIST_UPDATE_TYPE.USER_PRESENCE_CHANGED,
      {
        userId,
        status: response.status,
        previousStatus: response.previousStatus,
        trigger: 'manual',
        isPublicUser: userType === 'public',
        sessionId: payload.sessionId,
      },
    );

    return response;
  }

  private async handlePublicUserOnline(
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<void> {
    // Check the working hours and admin availability
    const availabilityInfo =
      await this.adminAvailabilityService.checkAvailability();
    if (!availabilityInfo.isAvailable) {
      this.logger.warn(`No admins available for public chat initialization`, {
        socketId,
        userId,
        userType,
        availabilityInfo,
      });
      await this.userEmitEventService.serviceOffline(
        { socketId },
        availabilityInfo,
      );
      throw new NoAdminAvailableException(availabilityInfo.offlineMessage);
    }
  }
}
