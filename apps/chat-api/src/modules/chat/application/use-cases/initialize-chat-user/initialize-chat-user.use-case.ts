import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_PARTICIPANT_STATUS } from '~/modules/chat/domain/constants/chat.constants';
import { NoAdminAvailableException } from '~/modules/chat/domain/exceptions/admin.exception';
import { AdminAvailabilityService } from '~/modules/chat/infrastructure/services/admin-availability.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { InitializeChatUserResponseDto } from '~/modules/chat/presentation/dtos/initialize-chat-user.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class InitializeChatUserUseCase {
  private readonly logger = new Logger(InitializeChatUserUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminAvailabilityService: AdminAvailabilityService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly transactionManager: TransactionManagerService,
    private readonly socketStateService: SocketStateService,
    private readonly userEmitEventService: UserEmitEventService,
  ) {}

  /**
   * Initializes an authenticated user
   * Flows:
   * 1. Check for existing chat session or create a new one
   * 2. Set user presence to online
   * 3. Track session events
   * 4. Check working hours
   * 5. Check available admins (don't throw error if none available)
   * 6. Assign session to an admin (if available)
   *
   * Note:
   * - Authenticated user still can initialize the session even if no admins are available
   */
  async execute(
    socket: AuthenticatedSocket,
    userId: string,
  ): Promise<InitializeChatUserResponseDto> {
    const socketId = socket.id;
    this.logger.info(`Initializing user chat`, { socketId, userId });

    // Register the socket ID to the socket state
    this.socketStateService.add(userId, socket);

    return await this.transactionManager.execute(undefined, async (tx) => {
      // Check existing session or create a new one
      const { session, restored } =
        await this.sessionManagementService.checkOrCreateSessionForUser(
          {
            userId,
            socketId,
            userType: 'user',
          },
          tx,
        );

      // Get previous presence state (if any)
      const previousPresence = await this.presenceService.getUserPresence(
        userId,
        'user',
      );

      // Set user presence to online
      const presence = await this.presenceService.setUserOnline(
        {
          userId,
          socketId,
          userType: 'user',
          sessionId: session.id,
        },
        tx,
      );

      // Track session initialization event
      // (Note: We do not await this to avoid delaying the response)
      this.sessionEventTrackingService
        .trackUserJoin(
          {
            userId,
            sessionId: session.id,
            userName: session.publicUserName!,
            actorType: 'user',
            reason: restored ? 'reconnect' : 'new_session',
          },
          tx,
        )
        .catch((err) => {
          this.logger.error(`Failed to track new_session event`, {
            sessionId: session.id,
            userId,
            error: err,
          });
        });

      // Check the working hours and admin availability
      const availabilityInfo =
        await this.adminAvailabilityService.checkAvailability();
      if (
        !availabilityInfo.isAvailable ||
        !availabilityInfo.isWithinWorkingHours
      ) {
        this.logger.warn(
          `No admins available or outside working hours for user chat session initialization`,
          {
            socketId,
            userId,
            availabilityInfo,
          },
        );
        return {
          status: SESSION_PARTICIPANT_STATUS.OFFLINE,
          sessionId: session.id,
          assignedAdmins: [],
          isRestored: restored,
          offlineMessage: availabilityInfo.offlineMessage,
          workingHours: availabilityInfo.workingHours,
        };
      }

      // Assign session to admin
      const assignedAdmin =
        await this.sessionManagementService.assignSessionToAdmin(
          { sessionId: session.id },
          tx,
        );
      if (!assignedAdmin) {
        this.logger.error(
          `Failed to assign admin for user chat session initialization`,
          {
            socketId,
            userId,
            sessionId: session.id,
          },
        );
        throw new NoAdminAvailableException();
      }

      if (restored) {
        await this.userEmitEventService.userStatusChanged({
          userId,
          userName: presence.name,
          userType: presence.userType,
          sessionId: session.id,
          status: SESSION_PARTICIPANT_STATUS.ONLINE,
          previousStatus:
            previousPresence?.status ?? SESSION_PARTICIPANT_STATUS.OFFLINE,
        });
      }

      const admin = {
        id: assignedAdmin.userId,
        name: assignedAdmin.name,
        firstName: assignedAdmin.name.split(' ')[0],
        lastName: assignedAdmin.name.split(' ').slice(1).join(' '),
        status: assignedAdmin.status,
      };

      return {
        status: SESSION_PARTICIPANT_STATUS.ONLINE,
        sessionId: session.id,
        name: presence?.name ?? null,
        assignedAdmins: [admin],
        isRestored: restored,
        workingHours: availabilityInfo.workingHours,
      };
    });
  }
}
