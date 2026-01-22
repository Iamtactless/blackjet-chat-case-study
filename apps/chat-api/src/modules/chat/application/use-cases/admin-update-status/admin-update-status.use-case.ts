import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminDisconnectionUseCase } from '../admin-disconnection/admin-disconnection.use-case';
import { AdminInitUseCase } from '../admin-init/admin-init.use-case';

import { SESSION_PARTICIPANT_STATUS } from '~/modules/chat/domain/constants/chat.constants';
import { UpdateAdminStatusFailedException } from '~/modules/chat/domain/exceptions/presence.exception';
import {
  AdminUpdateStatusRequestDto,
  AdminUpdateStatusResponseDto,
} from '~/modules/chat/presentation/dtos/admin-update-status.dto';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class AdminUpdateStatusUseCase {
  private readonly logger = new Logger(AdminUpdateStatusUseCase.name);

  constructor(
    private readonly adminDisconnectionUseCase: AdminDisconnectionUseCase,
    private readonly adminInitUseCase: AdminInitUseCase,
    private readonly transactionManager: TransactionManagerService,
  ) {}

  /**
   * Update admin status
   * - If offline: run the admin disconnection flow
   * - If online: run the admin initiation flow
   */
  async execute(
    payload: AdminUpdateStatusRequestDto,
    socket: AuthenticatedSocket,
    adminId: string,
  ): Promise<AdminUpdateStatusResponseDto> {
    this.logger.info(`Admin updating status`, {
      payload,
      socketId: socket.id,
      adminId,
    });

    const result = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        if (payload.status === SESSION_PARTICIPANT_STATUS.ONLINE) {
          this.logger.info(`Admin setting status to ONLINE`, {
            payload,
            socketId: socket.id,
            adminId,
          });
          const response = await this.adminInitUseCase.execute(
            socket,
            adminId,
            tx,
          );
          return {
            success: response.success,
            status: SESSION_PARTICIPANT_STATUS.ONLINE,
          };
        } else if (payload.status === SESSION_PARTICIPANT_STATUS.OFFLINE) {
          this.logger.info(`Admin setting status to OFFLINE`, {
            payload,
            socketId: socket.id,
            adminId,
          });
          const { success } = await this.adminDisconnectionUseCase.execute(
            socket.id,
            adminId,
            'manual offline by change status',
          );
          return {
            success,
            status: SESSION_PARTICIPANT_STATUS.OFFLINE,
          };
        } else {
          this.logger.warn(`Received unknown status: ${payload.status}`, {
            payload,
            socketId: socket.id,
            adminId,
          });
          throw new UpdateAdminStatusFailedException();
        }
      },
    );

    return result;
  }
}
