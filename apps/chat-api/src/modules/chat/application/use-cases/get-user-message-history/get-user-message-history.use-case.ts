import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { UserOnlyException } from '~/modules/chat/domain/exceptions/auth.exception';
import { HistoryManagementService } from '~/modules/chat/infrastructure/services/history-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import {
  GetUserMessageHistoryRequestDto,
  GetUserMessageHistoryResponseDto,
} from '~/modules/chat/presentation/dtos/get-user-message-history.dto';

@Injectable()
export class GetUserMessageHistoryUseCase {
  private readonly logger = new Logger(GetUserMessageHistoryUseCase.name);

  constructor(
    private readonly historyManagementService: HistoryManagementService,
    private readonly userEmitEventService: UserEmitEventService,
  ) {}

  /**
   * Get user message history
   */
  async execute(
    payload: GetUserMessageHistoryRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<GetUserMessageHistoryResponseDto> {
    this.logger.info(
      `Getting message history for userId: ${userId}, userType: ${userType}`,
      {
        payload,
      },
    );

    // Validate user type
    if (userType !== 'user' && userType !== 'public') {
      throw new UserOnlyException();
    }

    const result = await this.historyManagementService.getUserMessageHistory(
      payload,
      userId,
      userType,
    );

    await this.userEmitEventService.userChatHistory(result, socketId);

    return result;
  }
}
