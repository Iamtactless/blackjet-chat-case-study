import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { InitializeChatPublicResponseDto } from '../../presentation/dtos/initialize-chat-public.dto';
import { InitializeChatPublicUseCase } from '../use-cases/initialize-chat-public/initialize-chat-public.use-case';
import { InitializeChatUserUseCase } from '../use-cases/initialize-chat-user/initialize-chat-user.use-case';
import { InitializeChatUserResponseDto } from '../../presentation/dtos/initialize-chat-user.dto';

import { AdminInitResponseDto } from '~/modules/chat/presentation/dtos/admin-init.dto';
import { AdminInitUseCase } from '~/modules/chat/application/use-cases/admin-init/admin-init.use-case';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

@Injectable()
export class InitiationHandler {
  private readonly logger = new Logger(InitiationHandler.name);

  constructor(
    private readonly adminInitUseCase: AdminInitUseCase,
    private readonly initializeChatPublicUseCase: InitializeChatPublicUseCase,
    private readonly initializeChatUserUseCase: InitializeChatUserUseCase,
  ) {}

  async adminInit(
    socket: AuthenticatedSocket,
    adminId?: string,
  ): Promise<AdminInitResponseDto> {
    return await this.adminInitUseCase.execute(socket, adminId);
  }

  async initializeChatPublic(
    socket: AuthenticatedSocket,
    identifier: string,
    metadata: {
      userAgent?: string;
      ipAddress?: string;
    },
  ): Promise<InitializeChatPublicResponseDto> {
    return await this.initializeChatPublicUseCase.execute(
      socket,
      identifier,
      metadata,
    );
  }

  async initializeChatUser(
    socket: AuthenticatedSocket,
    userId: string,
  ): Promise<InitializeChatUserResponseDto> {
    return await this.initializeChatUserUseCase.execute(socket, userId);
  }
}
