import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { MessageManagementService } from '~/modules/chat/infrastructure/services/message-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  ReadMessageRequestDto,
  ReadMessageResponseDto,
} from '~/modules/chat/presentation/dtos/read-message.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class ReadMessageUseCase {
  private readonly logger = new Logger(ReadMessageUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly messageManagementService: MessageManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * Read some messages
   * - Validate the sesion
   * - If public user, validate working hours and online admins
   * - Emit the message to relevant parties
   */
  async execute(
    payload: ReadMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<ReadMessageResponseDto> {
    this.logger.info(`Unsend message request received`, {
      payload,
      userId,
      userType,
    });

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

    const readReceipts = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        const isReadAll =
          !payload.messageIds || payload.messageIds.length === 0;
        if (isReadAll) {
          return await this.messageManagementService.readAllMessages(
            payload.sessionId,
            userId,
            userType,
            tx,
          );
        } else {
          return await this.messageManagementService.readMessage(
            payload,
            userId,
            userType,
            tx,
          );
        }
      },
    );

    const response: ReadMessageResponseDto = {
      sessionId: payload.sessionId,
      userId,
      messageIds: readReceipts,
      readAt: new Date().toISOString(),
      isReadAll: !payload.messageIds, // if messageIds is undefined, it means all messages are read
    };

    await this.userEmitEventService.messageRead(response);
    await this.userEmitEventService.sendUnreadCountUpdate(payload.sessionId);
    await this.adminEmitEventService.broadcastSessionListUpdate(
      payload.sessionId,
      SESSION_LIST_UPDATE_TYPE.MESSAGE_READ,
      {
        userId,
        messageIds: response.messageIds,
        readAt: response.readAt,
        readCount: response.messageIds.length,
      },
    );

    return response;
  }
}
