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
import {
  GetUnreadCountRequestDto,
  GetUnreadCountResponseDto,
} from '~/modules/chat/presentation/dtos/get-unread-count.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class GetUnreadCountUseCase {
  private readonly logger = new Logger(GetUnreadCountUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly validationService: ValidationService,
    private readonly messageManagementService: MessageManagementService,
    private readonly userEmitEventService: UserEmitEventService,
  ) {}

  /**
   * Get unread count for user
   */
  async execute(
    payload: GetUnreadCountRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<GetUnreadCountResponseDto> {
    this.logger.info(`Get unread count request received`, {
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

    const unreadCount =
      await this.messageManagementService.getUnreadMessageCount(
        payload.sessionId,
        userType,
        userId,
      );

    const response: GetUnreadCountResponseDto = {
      sessionId: payload.sessionId,
      unreadCount,
      isInitial: true,
      timestamp: new Date().toISOString(),
    };

    await this.userEmitEventService.unreadCountUpdated(response);

    return response;
  }
}
