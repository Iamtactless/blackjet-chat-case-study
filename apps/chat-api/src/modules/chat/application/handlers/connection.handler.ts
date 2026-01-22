import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { UserType } from '@blackjet/auth';

import { AdminDisconnectionUseCase } from '../use-cases/admin-disconnection/admin-disconnection.use-case';
import { UserDisconnectionUseCase } from '../use-cases/user-disconnection/user-disconnection.use-case';
import {
  UserUpdateStatusRequestDto,
  UserUpdateStatusResponseDto,
} from '../../presentation/dtos/user-update-status.dto';
import { UserUpdateStatusUseCase } from '../use-cases/user-update-status/user-update-status.use-case';
import {
  AdminUpdateStatusRequestDto,
  AdminUpdateStatusResponseDto,
} from '../../presentation/dtos/admin-update-status.dto';
import { AdminUpdateStatusUseCase } from '../use-cases/admin-update-status/admin-update-status.use-case';
import { GetAdminStatsUseCase } from '../use-cases/get-admin-stats/get-admin-stats.use-case';
import { GetAdminStatsResponseDto } from '../../presentation/dtos/get-admin-stats.dto';
import { GetAvailableAdminUseCase } from '../use-cases/get-available-admins/get-available-admins.use-case';
import {
  GetAvailableAdminRequestDto,
  GetAvailableAdminResponseDto,
} from '../../presentation/dtos/get-available-admin.dto';

import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

@Injectable()
export class ConnectionHandler {
  private readonly logger = new Logger(ConnectionHandler.name);

  constructor(
    private readonly adminDisconnectionUseCase: AdminDisconnectionUseCase,
    private readonly userDisconnectionUseCase: UserDisconnectionUseCase,
    private readonly adminUpdateStatusUseCase: AdminUpdateStatusUseCase,
    private readonly userUpdateStatusUseCase: UserUpdateStatusUseCase,
    private readonly getAdminStatsUseCase: GetAdminStatsUseCase,
    private readonly getAvailableAdminUseCase: GetAvailableAdminUseCase,
  ) {}

  async adminDisconnection(
    socketId: string,
    adminId: string,
    reason?: string,
  ): Promise<void> {
    await this.adminDisconnectionUseCase.execute(socketId, adminId, reason);
    return;
  }

  async userDisconnection(
    socketId: string,
    userId: string,
    userType: UserType,
    reason?: string,
  ): Promise<void> {
    return this.userDisconnectionUseCase.execute(
      socketId,
      userId,
      userType,
      reason,
    );
  }

  async adminUpdateStatus(
    payload: AdminUpdateStatusRequestDto,
    socket: AuthenticatedSocket,
    userId: string,
  ): Promise<AdminUpdateStatusResponseDto> {
    return this.adminUpdateStatusUseCase.execute(payload, socket, userId);
  }

  async userUpdateStatus(
    payload: UserUpdateStatusRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<UserUpdateStatusResponseDto> {
    return this.userUpdateStatusUseCase.execute(
      payload,
      socketId,
      userId,
      userType,
    );
  }

  async getAdminStats(adminId: string): Promise<GetAdminStatsResponseDto> {
    return this.getAdminStatsUseCase.execute(adminId);
  }

  async getAvailableAdmins(
    payload: GetAvailableAdminRequestDto,
  ): Promise<GetAvailableAdminResponseDto> {
    return this.getAvailableAdminUseCase.execute(payload);
  }
}
