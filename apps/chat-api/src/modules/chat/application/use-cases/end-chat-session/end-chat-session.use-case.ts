import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { USER_TYPE } from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { SUCCESS_MESSAGE } from '~/modules/chat/domain/constants/message.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  EndChatSessionRequestDto,
  EndChatSessionResponseDto,
} from '~/modules/chat/presentation/dtos/enc-chat-session.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class EndChatSessionUseCase {
  private readonly logger = new Logger(EndChatSessionUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly validationService: ValidationService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
  ) {}

  /**
   * End chat session by the admin
   */
  async execute(
    payload: EndChatSessionRequestDto,
    adminId: string,
  ): Promise<EndChatSessionResponseDto> {
    this.logger.info(
      `Ending chat session: ${payload.sessionId} by admin: ${adminId}`,
      { payload },
    );

    const presence = await this.validationService.validateUser(
      adminId,
      USER_TYPE.ADMIN,
      payload.sessionId,
    );

    const session = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        // End the chat session
        const session = await this.sessionManagementService.promptEndChat(
          payload.sessionId,
          tx,
        );

        // Track session end event
        await this.sessionEventTrackingService.trackChatEndInitiated(
          {
            sessionId: session.id,
            initiatedBy: adminId,
            initiatedByName: presence.name,
            initiatedByType: USER_TYPE.ADMIN,
            reason: 'initiated_by_admin',
            initiatedMethod: 'admin_action',
          },
          tx,
        );

        return session;
      },
    );

    const endChatPromptedAt = session.endChatPromptedAt
      ? new Date(session.endChatPromptedAt).toISOString()
      : new Date().toISOString();

    // Notify user about chat end prompt
    await this.userEmitEventService.endChatPrompt({
      sessionId: session.id,
      promptedAt: endChatPromptedAt,
      message: SUCCESS_MESSAGE.END_CHAT_PROMPT,
      autoCloseWarning: SUCCESS_MESSAGE.END_CHAT_AUTO_CLOSE_WARNING,
    });

    // Notify admins about chat end prompt via session list update
    await this.adminEmitEventService.broadcastSessionListUpdate(
      session.id,
      SESSION_LIST_UPDATE_TYPE.END_CHAT_INITIATED,
      {
        promptedBy: adminId,
        promptedAt: endChatPromptedAt,
        message: SUCCESS_MESSAGE.END_CHAT_PROMPT,
      },
    );

    this.logger.info(
      `Successfully ended chat session: ${payload.sessionId} by admin: ${adminId}`,
    );

    return {
      success: true,
      session: {
        id: session.id,
        endChatPromptedAt,
      },
    };
  }
}
