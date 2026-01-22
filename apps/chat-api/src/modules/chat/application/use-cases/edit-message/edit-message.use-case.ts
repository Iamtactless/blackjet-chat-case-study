import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { MessageManagementService } from '~/modules/chat/infrastructure/services/message-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  EditMessageRequestDto,
  EditMessageResponseDto,
} from '~/modules/chat/presentation/dtos/edit-message.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class EditMessageUseCase {
  private readonly logger = new Logger(EditMessageUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly messageManagementService: MessageManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Edit a message from a user
   * - Validate the sesion
   * - If public user, validate working hours and online admins
   * - Validate message ownership
   * - Validate edit window
   * - Emit the message to relevant parties
   */
  async execute(
    payload: EditMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<EditMessageResponseDto> {
    this.logger.info(
      `Executing edit message for userId: ${userId}, userType: ${userType}`,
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
    this.validationService.validateEditWindow(message);

    const editedMessage = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        const editedMessage = await this.messageManagementService.editMessage(
          payload,
          message,
          userId,
          tx,
        );

        return editedMessage;
      },
    );

    const response: EditMessageResponseDto = {
      messageId: editedMessage.id,
      sessionId: editedMessage.sessionId,
      content: editedMessage.content ?? '',
      originalContent: editedMessage.originalContent ?? '',
      editedBy: userId,
      editedAt:
        editedMessage.editedAt?.toISOString() || new Date().toISOString(),
    };

    await this.userEmitEventService.messageEdited(response);
    await this.adminEmitEventService.broadcastSessionListUpdate(
      response.sessionId,
      SESSION_LIST_UPDATE_TYPE.MESSAGE_EDITED,
      {
        messageId: response.messageId,
        content: response.content,
        editedAt: response.editedAt,
        editedBy: response.editedBy,
        originalContent: response.originalContent,
      },
    );

    return response;
  }
}
