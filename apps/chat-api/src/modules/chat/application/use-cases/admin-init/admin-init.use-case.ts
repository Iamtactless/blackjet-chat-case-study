import { MainDrizzleTransactionScope } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  SESSION_PARTICIPANT_STATUS,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { SUCCESS_MESSAGE } from '~/modules/chat/domain/constants/message.constants';
import { CUSTOMER_SERVICE_PERMISSION } from '~/modules/chat/domain/constants/permission.constants';
import {
  AdminIdMissingException,
  AdminNotFoundException,
  InsufficientPermissionsException,
} from '~/modules/chat/domain/exceptions/admin.exception';
import { AdminRepository } from '~/modules/chat/infrastructure/repositories/admin.repository';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { AdminPermissionService } from '~/modules/chat/infrastructure/services/admin-permission.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SupervisorService } from '~/modules/chat/infrastructure/services/supervisor.service';
import { AdminInitResponseDto } from '~/modules/chat/presentation/dtos/admin-init.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';
import { SocketStateService } from '~/shared/infrastructure/socket-state/socket-state.service';

@Injectable()
export class AdminInitUseCase {
  private readonly logger = new Logger(AdminInitUseCase.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminRepository: AdminRepository,
    private readonly adminPermissionService: AdminPermissionService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly socketStateService: SocketStateService,
    private readonly transactionManager: TransactionManagerService,
    private readonly supervisorService: SupervisorService,
  ) {}

  /**
   * Executes the admin initiation use case.
   * Flows:
   * 1. Verify admin existence
   * 2. Check admin permissions
   * 3. Update presence service with permissions
   * 4. Assign to the unassigned sessions (if any)
   * 5. Broadcast to `new_session_assigned` event for each assigned session
   * 6. broadcast to `admin_availability_updated` event
   */
  async execute(
    socket: AuthenticatedSocket,
    adminId?: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<AdminInitResponseDto> {
    const socketId = socket.id;
    this.logger.info('Executing admin initiation use case', {
      adminId,
      socketId,
    });

    if (!adminId) {
      this.logger.warn('Admin ID not provided during initiation');
      throw new AdminIdMissingException();
    }

    // Register the socket ID to the socket state
    this.socketStateService.add(adminId, socket);

    const adminExists = await this.adminRepository.exists(adminId);
    if (!adminExists) {
      this.logger.warn('Admin not found during initiation', { adminId });
      throw new AdminNotFoundException();
    }

    const hasPermission = await this.adminPermissionService.hasPermission(
      adminId,
      CUSTOMER_SERVICE_PERMISSION,
      'write',
    );
    if (!hasPermission) {
      this.logger.warn('Admin lacks customer service permission', { adminId });
      throw new InsufficientPermissionsException();
    }

    return await this.transactionManager.execute(tx, async (transaction) => {
      await this.presenceService.setUserOnline(
        {
          userId: adminId,
          socketId,
          userType: USER_TYPE.ADMIN,
        },
        transaction,
      );

      const isSupervisor = await this.supervisorService.isSupervisor(adminId);

      if (!isSupervisor) {
        const unassignedSessions =
          await this.sessionManagementService.getUnassignedSessions(
            transaction,
          );

        this.logger.info(
          'Unassigned sessions fetched during admin initiation',
          {
            adminId,
            unassignedSessionCount: unassignedSessions.length,
          },
        );

        if (unassignedSessions.length > 0) {
          for (const session of unassignedSessions) {
            await this.sessionManagementService.assignAdminToSession(
              adminId,
              session.id,
              transaction,
            );

            this.logger.info('Assigned admin to unassigned session', {
              adminId,
              sessionId: session.id,
            });
          }
        } else {
          this.logger.warn(
            'No unassigned sessions found during admin initiation',
            {
              adminId,
            },
          );
        }
      } else {
        this.logger.info(
          'Admin is a supervisor, skipping unassigned session assignment',
          {
            adminId,
          },
        );
      }

      const availableAdmins = await this.presenceService.getOnlineAdmins();
      await this.adminEmitEventService.availabilityUpdate(availableAdmins);
      const currentAdmin = await this.presenceService.getUserPresence(
        adminId,
        USER_TYPE.ADMIN,
      );

      this.logger.info('Admin initiation use case completed', { adminId });

      return {
        success: true,
        adminId,
        name: currentAdmin?.name ?? null,
        message: SUCCESS_MESSAGE.ADMIN_INITIATED,
        overview: {
          onlineAdmins: availableAdmins.map((admin) => ({
            id: admin.userId,
            name: admin.name,
            status: admin.status,
            lastSeenAt: new Date(admin.lastSeen).toISOString(),
            activeSessionCount: admin.activeSessionCount ?? 0,
            isAvailable: admin.status === SESSION_PARTICIPANT_STATUS.ONLINE,
          })),
          totalOnlineAdmins: availableAdmins.length,
          timestamp: new Date().toISOString(),
        },
      };
    });
  }
}
