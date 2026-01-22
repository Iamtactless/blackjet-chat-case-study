import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  SESSION_PARTICIPANT_LEFT_REASONS,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';
import { getFirstName } from '~/shared/utils/display-name';

@Injectable()
export class AdminDisconnectionUseCase {
  private readonly logger = new Logger(AdminDisconnectionUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly presenceService: PresenceService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly userEmitEventService: UserEmitEventService,
  ) {}

  /**
   * Handles admin disconnection
   * Flows:
   * - If admin assigned to session with multiple admins (track and send admin leave event)
   * - Reassign the sessions assigned to another available admin (no need to track admin leave event)
   * - If no other admin available, unassign the sessions (for public user's session, send service offline event)
   * - Set admin presence to offline
   * - Leave all rooms: admins, session
   * - Send admin availability update to all admins
   */
  async execute(
    socketId: string,
    adminId: string,
    reason?: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<{ success: boolean }> {
    this.logger.info('Start handling admin disconnection', {
      socketId,
      adminId,
      reason,
    });

    // Get current presence
    const presence = await this.presenceService.getUserPresence(
      adminId,
      'admin',
    );
    if (!presence) {
      this.logger.warn(`No presence found for disconnected admin`, { adminId });
      return { success: false };
    }

    const assignedSession =
      await this.sessionManagementService.getAdminAssignedSessions(adminId);
    presence.assignedSessionIds = assignedSession.map((session) => session.id);

    this.logger.debug(`Disconnected admin presence`, { presence });

    // Handle sessions assigned to the disconnected admin within a transaction
    await this.transactionManager.execute(tx, async (transaction) => {
      if (
        presence.assignedSessionIds &&
        presence.assignedSessionIds.length > 0
      ) {
        this.logger.debug(`Handling sessions assigned to disconnected admin`, {
          adminId,
          assignedSessionIds: presence.assignedSessionIds,
        });

        // Set the presence status to offline first
        await this.presenceService.setUserOffline(
          adminId,
          USER_TYPE.ADMIN,
          transaction,
        );

        for (const sessionId of presence.assignedSessionIds) {
          const isMultipleAdminAssigned =
            await this.sessionManagementService.isMultipleAdminAssigned(
              sessionId,
            );

          // If admin assigned to session with multiple admins, remove the admin from the session,
          // and track admin leave
          if (isMultipleAdminAssigned) {
            this.logger.debug(
              `Session has multiple admins assigned, removing admin from session`,
              {
                adminId,
                sessionId,
              },
            );
            // Remove admin from the session
            // (Note: We do not unassign the session here, just remove the admin from the assigned admins list)
            await this.sessionManagementService.removeAdminFromSessions(
              [sessionId],
              adminId,
              transaction,
              {
                enableBroadcast: false,
                leftReason: SESSION_PARTICIPANT_LEFT_REASONS.DISCONNECTED,
              },
            );

            // Track admin leave event
            await this.sessionEventTrackingService.trackAdminLeft(
              {
                sessionId,
                adminId,
                adminName: getFirstName(presence.name),
                reason,
              },
              transaction,
            );

            // Send SESSION_REMOVED notification specifically to the admin being removed
            await this.adminEmitEventService.broadcastSessionListUpdateToAdmins(
              sessionId,
              SESSION_LIST_UPDATE_TYPE.SESSION_REMOVED,
              [adminId], // Only send to the admin being removed
              {
                adminId,
                sessionId,
                removedAt: new Date().toISOString(),
              },
              transaction,
            );
          } else {
            this.logger.debug(
              `Session has single admin assigned, removing admin and attempting reassignment`,
              {
                adminId,
                sessionId,
              },
            );

            await this.sessionManagementService.removeAdminFromSessions(
              [sessionId],
              adminId,
              transaction,
              {
                enableBroadcast: false,
                leftReason: SESSION_PARTICIPANT_LEFT_REASONS.DISCONNECTED,
              },
            );

            // Track admin leave event
            await this.sessionEventTrackingService.trackAdminLeft(
              {
                sessionId,
                adminId,
                adminName: getFirstName(presence.name),
                reason,
              },
              transaction,
            );

            const reassignedSessionCount =
              await this.sessionManagementService.reassignSessionsToAvailableAdmin(
                { sessionIds: [sessionId], excludeAdminIds: [adminId] },
                transaction,
              );

            this.logger.debug(`Reassigned session count`, {
              adminId,
              sessionId,
              reassignedSessionCount,
            });

            // Send SESSION_REMOVED notification to the disconnected admin
            await this.adminEmitEventService.broadcastSessionListUpdateToAdmins(
              sessionId,
              SESSION_LIST_UPDATE_TYPE.SESSION_REMOVED,
              [adminId],
              {
                adminId,
                sessionId,
                removedAt: new Date().toISOString(),
              },
              transaction,
            );

            if (reassignedSessionCount === 0) {
              this.logger.debug(
                `No other admin available, session is now unassigned`,
                {
                  adminId,
                  sessionId,
                },
              );

              // For public user's session, send service offline event
              const session =
                await this.sessionManagementService.getSessionById(sessionId);
              if (session && session.isPublicUser) {
                await this.userEmitEventService.serviceOffline({
                  sessionId: session.id,
                });
              }
            }
          }
        }
      } else {
        // Admin has no assigned sessions, just set offline
        await this.presenceService.setUserOffline(
          adminId,
          USER_TYPE.ADMIN,
          transaction,
        );
      }
    });

    // Send admin availability update to all admins
    await this.adminEmitEventService.availabilityUpdate();

    this.logger.info(`Completed admin disconnection handling`, { adminId });

    return { success: true };
  }
}
