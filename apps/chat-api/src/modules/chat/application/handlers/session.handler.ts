import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';
import { UserType } from '@blackjet/auth';

import { GetAdminSessionListUseCase } from '../use-cases/get-admin-session-list/get-admin-session-list.use-case';
import {
  GetAdminSessionListRequestDto,
  GetAdminSessionListResponseDto,
} from '../../presentation/dtos/get-admin-session-list.dto';
import { EndChatSessionUseCase } from '../use-cases/end-chat-session/end-chat-session.use-case';
import { RespondToEndChatUseCase } from '../use-cases/respond-to-end-chat/respond-to-end-chat.use-case';
import {
  EndChatSessionRequestDto,
  EndChatSessionResponseDto,
} from '../../presentation/dtos/enc-chat-session.dto';
import {
  RespondEndChatRequestDto,
  RespondEndChatResponseDto,
} from '../../presentation/dtos/respond-end-chat.dto';
import { AdminAvailabilityUseCase } from '../use-cases/admin-availability/admin-availability.use-case';
import { AdminAvailabilityResponseDto } from '../../presentation/dtos/admin-availability.dto';
import { EditUserNameUseCase } from '../use-cases/edit-user-name/edit-user-name.use-case';
import {
  EditUserNameRequestDto,
  EditUserNameResponseDto,
} from '../../presentation/dtos/edit-user-name.dto';
import { AddAdminToSessionUseCase } from '../use-cases/add-admin-to-session/add-admin-to-session.use-case';
import {
  AddAdminToSessionRequestDto,
  AddAdminToSessionResponseDto,
} from '../../presentation/dtos/add-admin-to-session.dto';
import {
  GetSupervisorSessionListRequestDto,
  GetSupervisorSessionListResponseDto,
} from '../../presentation/dtos/get-supervisor-session-list.dto';
import { GetSupervisorSessionListUseCase } from '../use-cases/get-supervisor-session-list/get-supervisor-session-list.use-case';

@Injectable()
export class SessionHandler {
  private readonly logger = new Logger(SessionHandler.name);

  constructor(
    private readonly getAdminSessionListUseCase: GetAdminSessionListUseCase,
    private readonly endChatSessionUseCase: EndChatSessionUseCase,
    private readonly respondToEndChatUseCase: RespondToEndChatUseCase,
    private readonly adminAvailabilityUseCase: AdminAvailabilityUseCase,
    private readonly editUserNameUseCase: EditUserNameUseCase,
    private readonly addAdminToSessionUseCase: AddAdminToSessionUseCase,
    private readonly getSupervisorSessionListUseCase: GetSupervisorSessionListUseCase,
  ) {}

  async getAdminSessionList(
    payload: GetAdminSessionListRequestDto,
    adminId: string,
  ): Promise<GetAdminSessionListResponseDto> {
    return this.getAdminSessionListUseCase.execute(payload, adminId);
  }

  async endChatSession(
    payload: EndChatSessionRequestDto,
    adminId: string,
  ): Promise<EndChatSessionResponseDto> {
    return this.endChatSessionUseCase.execute(payload, adminId);
  }

  async respondToEndChat(
    payload: RespondEndChatRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<RespondEndChatResponseDto> {
    return this.respondToEndChatUseCase.execute(payload, userId, userType);
  }

  async adminAvailability(): Promise<AdminAvailabilityResponseDto> {
    return this.adminAvailabilityUseCase.execute();
  }

  async editUserName(
    payload: EditUserNameRequestDto,
    adminId: string,
  ): Promise<EditUserNameResponseDto> {
    return this.editUserNameUseCase.execute(payload, adminId);
  }

  async addAdminToSession(
    payload: AddAdminToSessionRequestDto,
    adminId: string,
  ): Promise<AddAdminToSessionResponseDto> {
    return this.addAdminToSessionUseCase.execute(payload, adminId);
  }

  async getSupervisorSessionList(
    payload: GetSupervisorSessionListRequestDto,
    adminId: string,
  ): Promise<GetSupervisorSessionListResponseDto> {
    return this.getSupervisorSessionListUseCase.execute(payload, adminId);
  }
}
