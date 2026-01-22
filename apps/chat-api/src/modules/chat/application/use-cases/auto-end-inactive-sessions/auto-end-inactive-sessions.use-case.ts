import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  APP_VARIABLE_NAMES,
  GATEWAY_NAMESPACE,
} from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { Session } from '~/modules/chat/domain/entities/session.entity';
import { AppVariableRepository } from '~/modules/chat/infrastructure/repositories/app-variable.repository';
import { SessionRepository } from '~/modules/chat/infrastructure/repositories/session.repository';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SessionRoomService } from '~/modules/chat/infrastructure/services/session-room.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { AutoEndInactiveSessionResponseDto } from '~/modules/chat/presentation/dtos/auto-end-inactive-session.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class AutoEndInactiveSessionsUseCase {
  private readonly logger = new Logger(AutoEndInactiveSessionsUseCase.name);
  private readonly DEFAULT_INACTIVITY_MINUTES = 4320; // 3 days (72 hours)

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly sessionRepository: SessionRepository,
    private readonly sessionManagementService: SessionManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly sessionRoomService: SessionRoomService,
    private readonly appVariableRepository: AppVariableRepository,
  ) {}

  async execute(): Promise<AutoEndInactiveSessionResponseDto> {
    this.logger.info('Starting auto-end inactive sessions job');

    const inactivityMinutes = await this.getInactivityMinutes();
    const inactiveSessions = await this.sessionRepository.findInactiveSessions(
      inactivityMinutes,
    );

    this.logger.info('Found inactive sessions to end', {
      count: inactiveSessions.length,
      inactivityMinutes,
    });

    let successCount = 0;
    let failedCount = 0;

    for (const session of inactiveSessions) {
      try {
        await this.endInactiveSession(session);
        successCount++;
      } catch (error) {
        failedCount++;
        this.logger.error('Failed to auto-end inactive session', {
          sessionId: session.id,
          error: error instanceof Error ? error.message : 'Unknown error',
        });
      }
    }

    const result: AutoEndInactiveSessionResponseDto = {
      total: inactiveSessions.length,
      success: successCount,
      failed: failedCount,
      inactivityMinutes,
    };

    this.logger.info('Completed auto-end inactive sessions job', { result });

    return result;
  }

  private async getInactivityMinutes(): Promise<number> {
    try {
      const appVariable = await this.appVariableRepository.findByName(
        APP_VARIABLE_NAMES.AUTO_END_CHAT_SESSION_INACTIVITY_MINS,
      );

      if (appVariable && appVariable.activeStatus) {
        const minutes = parseInt(appVariable.value, 10);
        if (!isNaN(minutes) && minutes > 0) {
          return minutes;
        }
      }

      this.logger.warn(
        'App variable not found or invalid, using default inactivity minutes',
        {
          default: this.DEFAULT_INACTIVITY_MINUTES,
        },
      );
      return this.DEFAULT_INACTIVITY_MINUTES;
    } catch (error) {
      this.logger.error(
        'Failed to fetch inactivity minutes from app variable',
        {
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      );
      return this.DEFAULT_INACTIVITY_MINUTES;
    }
  }

  private async endInactiveSession(session: Session): Promise<void> {
    const endedAt = new Date().toISOString();

    await this.transactionManager.execute(undefined, async (tx) => {
      // End the session
      const updatedSession = await this.sessionRepository.update(
        Session.endChat(session),
        tx,
      );

      // Track the session end event
      await this.sessionEventTrackingService.trackChatEnd(
        {
          sessionId: session.id,
          endedBy: null,
          endedByName: 'System',
          endedByType: 'system',
          reason: 'inactivity_timeout',
        },
        tx,
      );

      this.logger.info('Auto-ended inactive session', {
        sessionId: session.id,
        lastActivityAt: session.lastActivityAt,
        newStatus: updatedSession.status,
      });
    });

    // Notify users about session closure
    await this.userEmitEventService.sessionClosed({
      sessionId: session.id,
      userId: null,
      closedAt: endedAt,
      reason: 'inactivity_timeout',
    });

    // Notify admins about session closure via session list update
    await this.adminEmitEventService.broadcastSessionListUpdate(
      session.id,
      SESSION_LIST_UPDATE_TYPE.END_CHAT_RESPONDED,
      {
        response: 'end',
        respondedAt: endedAt,
        newStatus: 'RESOLVED',
        sessionClosed: true,
      },
    );

    // Leave session rooms for assigned admins
    const assignedAdmins =
      await this.sessionManagementService.getAssignedAdminsForSession(
        session.id,
      );
    for (const admin of assignedAdmins) {
      await this.sessionRoomService.leaveSessionRoom(
        session.id,
        admin.userId,
        GATEWAY_NAMESPACE.ADMIN,
      );
    }
  }
}
