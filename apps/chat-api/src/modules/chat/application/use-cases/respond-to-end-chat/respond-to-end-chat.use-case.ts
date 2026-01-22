import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  GATEWAY_NAMESPACE,
  RESPOND_END_CHAT,
} from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SessionRoomService } from '~/modules/chat/infrastructure/services/session-room.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  RespondEndChatRequestDto,
  RespondEndChatResponseDto,
} from '~/modules/chat/presentation/dtos/respond-end-chat.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class RespondToEndChatUseCase {
  private readonly logger = new Logger(RespondToEndChatUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly validationService: ValidationService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly sessionRoomService: SessionRoomService,
  ) {}

  /**
   * Respond to the end chat by the user
   */
  async execute(
    payload: RespondEndChatRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<RespondEndChatResponseDto> {
    this.logger.info(`User responding the end chat session`, {
      userId,
      userType,
      payload,
    });

    const presence = await this.validationService.validateUser(
      userId,
      userType,
      payload.sessionId,
    );
    const isEnded = payload.response === RESPOND_END_CHAT.END;

    const session = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        // End the chat session
        const session =
          await this.sessionManagementService.respondToEndChatPrompt(
            payload.sessionId,
            isEnded,
            tx,
          );

        // Track session end event
        if (isEnded) {
          await this.sessionEventTrackingService.trackChatEnd(
            {
              sessionId: session.id,
              endedBy: userId,
              endedByName: presence.name,
              endedByType: userType,
              reason: 'user_ended',
            },
            tx,
          );
        }

        return session;
      },
    );

    const endChatRespondedAt = session.endChatRespondedAt
      ? new Date(session.endChatRespondedAt).toISOString()
      : new Date().toISOString();

    // Notify admin about the end chat response
    await this.userEmitEventService.endChatResponse({
      sessionId: session.id,
      response: payload.response,
      respondedAt: endChatRespondedAt,
      newStatus: session.status,
    });

    // Notify admins about chat end response via session list update
    await this.adminEmitEventService.broadcastSessionListUpdate(
      session.id,
      SESSION_LIST_UPDATE_TYPE.END_CHAT_RESPONDED,
      {
        response: payload.response,
        respondedAt: endChatRespondedAt,
        newStatus: session.status,
        sessionClosed: isEnded,
      },
    );

    if (isEnded) {
      await this.userEmitEventService.sessionClosed({
        sessionId: session.id,
        userId,
        closedAt: endChatRespondedAt,
        reason: 'user_ended',
      });

      const assignedAdmins =
        await this.sessionManagementService.getAssignedAdminsForSession(
          payload.sessionId,
        );
      if (assignedAdmins.length > 0) {
        // Leave the session room for the assigned admins
        for (const admin of assignedAdmins) {
          await this.sessionRoomService.leaveSessionRoom(
            session.id,
            admin.userId,
            GATEWAY_NAMESPACE.ADMIN,
          );
        }
      }

      // Leave the session room for user
      await this.sessionRoomService.leaveSessionRoom(
        session.id,
        userId,
        GATEWAY_NAMESPACE.USER,
      );
    }

    this.logger.info(`User responded to end chat session successfully`, {
      userId,
      userType,
      sessionId: session.id,
      response: payload.response,
    });

    return {
      success: true,
      session: {
        id: session.id,
        status: session.status,
        endChatResponse: payload.response,
        endChatRespondedAt,
      },
    };
  }
}
