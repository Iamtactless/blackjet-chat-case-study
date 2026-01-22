import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { USER_TYPE } from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { TypingIndicatorService } from '~/modules/chat/infrastructure/services/typing-indicator.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  TypingRequestDto,
  TypingResponseDto,
} from '~/modules/chat/presentation/dtos/typing.dto';

@Injectable()
export class UserTypingUseCase {
  private readonly logger = new Logger(UserTypingUseCase.name);

  constructor(
    private readonly typingIndicatorService: TypingIndicatorService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly validationService: ValidationService,
    private readonly adminEmitEventService: AdminEmitEventService,
  ) {}

  /**
   * User typing use case execution
   * - Validate the session
   * - If public user, validate working hours and online admins
   * - Emit the typing to relevant parties
   */
  async execute(
    payload: TypingRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<TypingResponseDto> {
    this.logger.info(
      `Executing user typing indicator for userId: ${userId}, userType: ${userType}`,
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

    await this.typingIndicatorService.handleTyping(
      userId,
      userType,
      payload.sessionId,
      payload.isTyping,
    );

    const response: TypingResponseDto = {
      sessionId: payload.sessionId,
      userId,
      isTyping: payload.isTyping,
      name: presence.name,
      senderType: userType,
    };

    await this.userEmitEventService.userTyping(
      response,
      payload.sessionId,
      userType,
    );

    if (userType !== USER_TYPE.ADMIN) {
      await this.adminEmitEventService.broadcastSessionListUpdate(
        payload.sessionId,
        SESSION_LIST_UPDATE_TYPE.USER_TYPING,
        {
          sessionId: payload.sessionId,
          userId,
          isTyping: payload.isTyping,
          name: presence.name,
          senderType: userType,
        },
      );
    }

    return response;
  }
}
