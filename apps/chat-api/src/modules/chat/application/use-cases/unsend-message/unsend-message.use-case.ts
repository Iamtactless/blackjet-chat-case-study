import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { MessageManagementService } from '~/modules/chat/infrastructure/services/message-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  UnsendMessageRequestDto,
  UnsendMessageResponseDto,
} from '~/modules/chat/presentation/dtos/unsend-message.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class UnsendMessageUseCase {
  private readonly logger = new Logger(UnsendMessageUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly messageManagementService: MessageManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Unsend a message from a user
   * - Validate the sesion
   * - If public user, validate working hours and online admins
   * - Validate message ownership
   * - Emit the message to relevant parties
   */
  async execute(
    payload: UnsendMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<UnsendMessageResponseDto> {
    this.logger.info(
      `Executing unsend message for userId: ${userId}, userType: ${userType}`,
      {
        payload,
      },
    );

    const presence = await this.validationService.validateUser(
      userId,
      userType,
    );

    this.logger.info(
      `User presence for userId: ${userId}, userType: ${userType}`,
      {
        presence,
      },
    );

    const message = await this.messageManagementService.getMessageById(
      payload.messageId,
    );

    this.validationService.validateMessageOwnership(message, userId, userType);

    const unsentMessage = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        const unsentMessage = await this.messageManagementService.unsendMessage(
          payload,
          message,
          userId,
          tx,
        );

        return unsentMessage;
      },
    );

    const response: UnsendMessageResponseDto = {
      messageId: unsentMessage.id,
      sessionId: unsentMessage.sessionId,
      deletedBy: userId,
      deletedAt:
        unsentMessage.editedAt?.toISOString() || new Date().toISOString(),
    };

    await this.userEmitEventService.messageUnsent(response);
    await this.adminEmitEventService.broadcastSessionListUpdate(
      unsentMessage.sessionId,
      SESSION_LIST_UPDATE_TYPE.MESSAGE_UNSENT,
      {
        messageId: unsentMessage.id,
        deletedAt:
          unsentMessage.editedAt?.toISOString() || new Date().toISOString(),
        deletedBy: userId,
      },
    );

    return response;
  }
}
