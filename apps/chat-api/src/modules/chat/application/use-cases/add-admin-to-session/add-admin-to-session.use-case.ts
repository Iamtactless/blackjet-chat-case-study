import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { USER_TYPE } from '~/modules/chat/domain/constants/chat.constants';
import { PresenceNotFoundException } from '~/modules/chat/domain/exceptions/presence.exception';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';
import {
  AddAdminToSessionRequestDto,
  AddAdminToSessionResponseDto,
} from '~/modules/chat/presentation/dtos/add-admin-to-session.dto';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import {
  AdminAlreadyAssignedException,
  InsufficientPermissionsException,
} from '~/modules/chat/domain/exceptions/admin.exception';
import { AdminPermissionService } from '~/modules/chat/infrastructure/services/admin-permission.service';
import { CUSTOMER_SERVICE_PERMISSION } from '~/modules/chat/domain/constants/permission.constants';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';

@Injectable()
export class AddAdminToSessionUseCase {
  private readonly logger = new Logger(AddAdminToSessionUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly validationService: ValidationService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly adminPermissionService: AdminPermissionService,
    private readonly presenceService: PresenceService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Add admin to session
   */
  async execute(
    payload: AddAdminToSessionRequestDto,
    adminId: string,
  ): Promise<AddAdminToSessionResponseDto> {
    this.logger.info(`Adding admin to session for adminId: ${adminId}`, {
      payload,
    });

    const presence = await this.validationService.validateUser(
      adminId,
      USER_TYPE.ADMIN,
      payload.sessionId,
    );

    this.logger.info(`Validated admin presence`, { presence });

    const result = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        // Validate target admin presence
        const targetPresence = await this.presenceService.getUserPresence(
          payload.targetAdminId,
          USER_TYPE.ADMIN,
          true,
        );
        if (!targetPresence) {
          this.logger.warn('Target admin presence not found', {
            targetAdminId: payload.targetAdminId,
          });
          throw new PresenceNotFoundException();
        }

        // Validate if admin has access or not
        const hasPermission = await this.adminPermissionService.hasPermission(
          payload.targetAdminId,
          CUSTOMER_SERVICE_PERMISSION,
          'write',
        );
        if (!hasPermission) {
          this.logger.warn('Admin lacks customer service permission', {
            targetAdminId: payload.targetAdminId,
          });
          throw new InsufficientPermissionsException();
        }

        // Validate if admin has been assigned to the session
        const assignedSession =
          await this.sessionManagementService.getAdminAssignedSessions(
            payload.targetAdminId,
            { isCurrentlyAssigned: true },
            tx,
          );
        const isAssigned = assignedSession.find(
          (session) => session.id === payload.sessionId,
        );
        if (isAssigned) {
          this.logger.warn(`Admin already assigned to session`, {
            targetAdminId: payload.targetAdminId,
            sessionId: payload.sessionId,
          });
          throw new AdminAlreadyAssignedException();
        }

        // Add admin to session
        await this.sessionManagementService.assignAdminToSession(
          payload.targetAdminId,
          payload.sessionId,
          tx,
        );

        // Track admin joined event
        await this.sessionEventTrackingService.trackAdminJoined(
          {
            sessionId: payload.sessionId,
            adminId: payload.targetAdminId,
            adminName: targetPresence.name,
            assignmentMethod: 'manual',
          },
          tx,
        );
        await this.sessionEventTrackingService.trackAddNewAdmin(
          {
            sessionId: payload.sessionId,
            addedAdminId: payload.targetAdminId,
            addedAdminName: targetPresence.name,
            addedBy: adminId,
            addedByName: presence.name,
            reason: 'manual',
          },
          tx,
        );

        await this.adminEmitEventService.newSessionAssigned(
          payload.sessionId,
          payload.targetAdminId,
          undefined,
          tx,
        );

        const availableAdmins = await this.presenceService.getOnlineAdmins();
        await this.adminEmitEventService.availabilityUpdate(availableAdmins);

        return targetPresence;
      },
    );

    const response: AddAdminToSessionResponseDto = {
      sessionId: payload.sessionId,
      addedAdminId: payload.targetAdminId,
      addedAdminName: result.name,
      addedBy: adminId,
      addedByName: presence.name,
      joinedAt: new Date().toISOString(),
    };

    this.logger.info(`Admin added to session successfully`, { response });

    return response;
  }
}
