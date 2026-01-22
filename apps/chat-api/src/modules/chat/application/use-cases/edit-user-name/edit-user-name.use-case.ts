import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { USER_TYPE } from '~/modules/chat/domain/constants/chat.constants';
import { SESSION_LIST_UPDATE_TYPE } from '~/modules/chat/domain/constants/event.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  EditUserNameRequestDto,
  EditUserNameResponseDto,
} from '~/modules/chat/presentation/dtos/edit-user-name.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class EditUserNameUseCase {
  private readonly logger = new Logger(EditUserNameUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly validationService: ValidationService,
  ) {}

  /**
   * Edit public user's name
   */
  async execute(
    payload: EditUserNameRequestDto,
    adminId: string,
  ): Promise<EditUserNameResponseDto> {
    this.logger.info(`Admin editing user's name in chat session`, {
      adminId,
      payload,
    });

    await this.validationService.validateUser(
      adminId,
      USER_TYPE.ADMIN,
      payload.sessionId,
    );

    const { session, presence, previousName } =
      await this.transactionManager.execute(undefined, async (tx) => {
        // Edit public user's name
        const result = await this.sessionManagementService.editPublicUserName(
          payload.sessionId,
          payload.newName,
          tx,
        );

        return result;
      });

    const response: EditUserNameResponseDto = {
      sessionId: session.id,
      userId: presence.userId,
      userType: presence.userType,
      previousName,
      newName: payload.newName,
      updatedBy: adminId,
      updatedAt: new Date().toISOString(),
    };

    // Notify user about name update
    await this.userEmitEventService.userNameUpdated(response);
    // Notify admins about chat end prompt via session list update
    await this.adminEmitEventService.broadcastSessionListUpdate(
      session.id,
      SESSION_LIST_UPDATE_TYPE.USER_NAME_UPDATED,
      {
        previousName,
        newName: payload.newName,
        updatedBy: adminId,
        sessionId: session.id,
      },
    );

    this.logger.info(`Admin successfully edited user's name in chat session`, {
      adminId,
      payload,
    });

    return response;
  }
}
