import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  SESSION_PARTICIPANT_STATUS,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { NoAdminAvailableException } from '~/modules/chat/domain/exceptions/admin.exception';
import { OutsideWorkingHoursException } from '~/modules/chat/domain/exceptions/session.exception';
import { AdminAvailabilityService } from '~/modules/chat/infrastructure/services/admin-availability.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { InitializeChatPublicResponseDto } from '~/modules/chat/presentation/dtos/initialize-chat-public.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class InitializeChatPublicUseCase {
  private readonly logger = new Logger(InitializeChatPublicUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminAvailabilityService: AdminAvailabilityService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly transactionManager: TransactionManagerService,
    private readonly socketStateService: SocketStateService,
  ) {}

  /**
   * Initializes a public chat session.
   * Flows:
   * 1. Check working hours
   * 2. Check available admins (throw error if none available)
   * 3. Check for existing chat session or create a new one
   * 4. Assign session to an admin
   * 5. Set user presence to online
   * 6. Track session events
   */
  async execute(
    socket: AuthenticatedSocket,
    identifier: string,
    metadata: {
      userAgent?: string;
      ipAddress?: string;
    },
  ): Promise<InitializeChatPublicResponseDto> {
    const socketId = socket.id;
    this.logger.info(`Initializing public chat`, {
      socketId,
      identifier,
      metadata,
    });

    // Register the socket ID to the socket state
    this.socketStateService.add(identifier, socket);

    // Check the working hours and admin availability
    // TODO: When there's an admin online even though it's outside working hours,
    // we might want to allow chat initialization
    const availabilityInfo =
      await this.adminAvailabilityService.checkAvailability();
    if (!availabilityInfo.isAvailable) {
      this.logger.warn(`No admins available for public chat initialization`, {
        socketId,
        identifier,
        availabilityInfo,
      });
      await this.userEmitEventService.serviceOffline(
        { socketId },
        availabilityInfo,
      );
      throw new NoAdminAvailableException(availabilityInfo.offlineMessage);
    }

    return await this.transactionManager.execute(undefined, async (tx) => {
      // Check existing session or create a new one
      const { session, restored } =
        await this.sessionManagementService.checkOrCreateSessionForUser(
          {
            userId: identifier,
            socketId,
            userType: USER_TYPE.PUBLIC,
            metadata,
          },
          tx,
        );

      // Get assigned admins for the session
      let assignedAdmins =
        await this.sessionManagementService.getAssignedAdminsForSession(
          session.id,
          tx,
        );

      if (assignedAdmins.length > 0) {
        this.logger.info(
          `Public chat session already has assigned admins, skipping assignment`,
          {
            socketId,
            identifier,
            sessionId: session.id,
            assignedAdmins,
          },
        );
      } else {
        this.logger.info(
          `No assigned admins for public chat session, proceeding to assign`,
          {
            socketId,
            identifier,
            sessionId: session.id,
          },
        );

        // Assign session to admin
        const assignedAdmin =
          await this.sessionManagementService.assignSessionToAdmin(
            { sessionId: session.id },
            tx,
          );
        if (!assignedAdmin) {
          this.logger.error(`Failed to assign admin to public chat session`, {
            socketId,
            identifier,
            sessionId: session.id,
          });
          throw new NoAdminAvailableException();
        }

        assignedAdmins = [assignedAdmin];
      }

      // Get previous presence state (if any)
      // const previousPresence = await this.presenceService.getUserPresence(identifier, USER_TYPE.PUBLIC);

      // Set user presence to online
      await this.presenceService.setUserOnline(
        {
          userId: identifier,
          socketId,
          userType: USER_TYPE.PUBLIC,
          sessionId: session.id,
        },
        tx,
      );

      // Track session initialization event
      // (Note: We do not await this to avoid delaying the response)
      this.sessionEventTrackingService
        .trackUserJoin(
          {
            userId: identifier,
            sessionId: session.id,
            userName: session.publicUserName!,
            actorType: USER_TYPE.PUBLIC,
            reason: restored ? 'reconnect' : 'new_session',
            metadata: {
              publicUserIdentifier: identifier,
              ...metadata,
            },
          },
          tx,
        )
        .catch((err) => {
          this.logger.error(`Failed to track new_session event`, {
            sessionId: session.id,
            userId: identifier,
            error: err,
          });
        });

      return {
        status: SESSION_PARTICIPANT_STATUS.ONLINE,
        sessionId: session.id,
        name: session.publicUserName,
        assignedAdmins: assignedAdmins.map((admin) => ({
          id: admin.userId,
          name: admin.name,
          firstName: admin.name.split(' ')[0],
          lastName: admin.name.split(' ').slice(1).join(' '),
          status: admin.status,
        })),
        isRestored: restored,
        workingHours: availabilityInfo.workingHours,
      };
    });
  }
}
