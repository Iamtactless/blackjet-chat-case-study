import { UserType } from '@blackjet/auth';
import { Injectable } from '@nestjs/common';

import { SendMessageUseCase } from '../use-cases/send-message/send-message.use-case';
import {
  SendMessageRequestDto,
  SendMessageResponseDto,
} from '../../presentation/dtos/send-message.dto';
import { EditMessageUseCase } from '../use-cases/edit-message/edit-message.use-case';
import {
  EditMessageRequestDto,
  EditMessageResponseDto,
} from '../../presentation/dtos/edit-message.dto';
import {
  UnsendMessageRequestDto,
  UnsendMessageResponseDto,
} from '../../presentation/dtos/unsend-message.dto';
import { UnsendMessageUseCase } from '../use-cases/unsend-message/unsend-message.use-case';
import { ReadMessageUseCase } from '../use-cases/read-message/read-message.use-case';
import {
  ReadMessageRequestDto,
  ReadMessageResponseDto,
} from '../../presentation/dtos/read-message.dto';
import {
  GetUserMessageHistoryRequestDto,
  GetUserMessageHistoryResponseDto,
} from '../../presentation/dtos/get-user-message-history.dto';
import { GetUserMessageHistoryUseCase } from '../use-cases/get-user-message-history/get-user-message-history.use-case';
import {
  GetAdminChatHistoryRequestDto,
  GetAdminChatHistoryResponseDto,
} from '../../presentation/dtos/get-admin-chat-history.dto';
import { GetAdminChatHistoryUseCase } from '../use-cases/get-admin-chat-history/get-admin-chat-history.use-case';
import { GetUnreadCountUseCase } from '../use-cases/get-unread-count/get-unread-count.use-case';
import {
  GetUnreadCountRequestDto,
  GetUnreadCountResponseDto,
} from '../../presentation/dtos/get-unread-count.dto';

@Injectable()
export class MessageHandler {
  constructor(
    private readonly sendMessageUseCase: SendMessageUseCase,
    private readonly editMessageUseCase: EditMessageUseCase,
    private readonly unsendMessageUseCase: UnsendMessageUseCase,
    private readonly readMessageUseCase: ReadMessageUseCase,
    private readonly getUserMessageHistoryUseCase: GetUserMessageHistoryUseCase,
    private readonly getAdminChatHistoryUseCase: GetAdminChatHistoryUseCase,
    private readonly getUnreadCountUseCase: GetUnreadCountUseCase,
  ) {}

  async sendMessage(
    payload: SendMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<SendMessageResponseDto> {
    return this.sendMessageUseCase.execute(payload, userId, userType);
  }

  async editMessage(
    payload: EditMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<EditMessageResponseDto> {
    return this.editMessageUseCase.execute(payload, userId, userType);
  }

  async unsendMessage(
    payload: UnsendMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<UnsendMessageResponseDto> {
    return this.unsendMessageUseCase.execute(payload, userId, userType);
  }

  async readMessage(
    payload: ReadMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<ReadMessageResponseDto> {
    return this.readMessageUseCase.execute(payload, userId, userType);
  }

  async getMessageHistory(
    payload: GetUserMessageHistoryRequestDto,
    socketId: string,
    userId: string,
    userType: UserType,
  ): Promise<GetUserMessageHistoryResponseDto> {
    return this.getUserMessageHistoryUseCase.execute(
      payload,
      socketId,
      userId,
      userType,
    );
  }

  async getAdminChatHistory(
    payload: GetAdminChatHistoryRequestDto,
    socketId: string,
    adminId: string,
  ): Promise<GetAdminChatHistoryResponseDto> {
    return this.getAdminChatHistoryUseCase.execute(payload, socketId, adminId);
  }

  async getUnreadCount(
    payload: GetUnreadCountRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<GetUnreadCountResponseDto> {
    return this.getUnreadCountUseCase.execute(payload, userId, userType);
  }
}
