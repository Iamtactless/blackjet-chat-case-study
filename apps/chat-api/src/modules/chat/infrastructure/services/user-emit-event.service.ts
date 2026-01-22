import { UserType } from '@blackjet/auth';
import { Injectable } from '@nestjs/common';

import {
  GATEWAY_NAMESPACE,
  SessionParticipantStatus,
} from '../../domain/constants/chat.constants';
import {
  SESSION_LISTENER_EVENTS,
  UPLOAD_FILE_LISTENER_EVENTS,
  USER_LISTENER_EVENTS,
} from '../../domain/constants/event.constants';
import { CompleteFileUploadResponseDto } from '../../presentation/dtos/complete-file-upload.dto';
import { EditMessageResponseDto } from '../../presentation/dtos/edit-message.dto';
import { EndChatPromptDto } from '../../presentation/dtos/enc-chat-session.dto';
import { GetUserMessageHistoryResponseDto } from '../../presentation/dtos/get-user-message-history.dto';
import { ReadMessageResponseDto } from '../../presentation/dtos/read-message.dto';
import {
  EndChatResponseDto,
  SessionClosedDto,
} from '../../presentation/dtos/respond-end-chat.dto';
import { SendMessageResponseDto } from '../../presentation/dtos/send-message.dto';
import { TypingResponseDto } from '../../presentation/dtos/typing.dto';
import { UnsendMessageResponseDto } from '../../presentation/dtos/unsend-message.dto';
import { FileUploadProgressResponseDto } from '../../presentation/dtos/upload-file-chunk.dto';
import { EditUserNameResponseDto } from '../../presentation/dtos/edit-user-name.dto';
import { GetUnreadCountResponseDto } from '../../presentation/dtos/get-unread-count.dto';

import {
  AdminAvailabilityService,
  AvailabilityInfo,
} from './admin-availability.service';
import { MessageManagementService } from './message-management.service';

import { CrossNamespaceService } from '~/shared/infrastructure/cross-namespace/cross-namespace.service';

@Injectable()
export class UserEmitEventService {
  constructor(
    private readonly crossNamespaceService: CrossNamespaceService,
    private readonly adminAvailabilityService: AdminAvailabilityService,
    private readonly messageManagementService: MessageManagementService,
  ) {}

  async serviceOffline(
    params: { sessionId?: string; socketId?: string },
    availabilityInfo?: AvailabilityInfo,
  ): Promise<void> {
    let offlineMessage = availabilityInfo?.offlineMessage;
    let workingHours = availabilityInfo?.workingHours;
    if (!offlineMessage && !workingHours) {
      const availabilityInfo =
        await this.adminAvailabilityService.checkAvailability();
      offlineMessage = availabilityInfo.offlineMessage;
      workingHours = availabilityInfo.workingHours;
    }

    if (params.socketId) {
      await this.crossNamespaceService.emitToSocket({
        socketId: params.socketId,
        event: USER_LISTENER_EVENTS.SERVICE_OFFLINE,
        namespace: GATEWAY_NAMESPACE.USER,
        data: {
          message: offlineMessage,
          workingHours,
        },
      });
      return;
    }

    if (params.sessionId) {
      await this.crossNamespaceService.emitToSession({
        sessionId: params.sessionId,
        event: USER_LISTENER_EVENTS.SERVICE_OFFLINE,
        namespace: GATEWAY_NAMESPACE.USER,
        data: {
          message: offlineMessage,
          workingHours,
        },
      });
      return;
    }
  }

  async userStatusChanged(params: {
    userId: string;
    sessionId: string;
    userType: UserType;
    userName: string;
    status: SessionParticipantStatus;
    previousStatus?: SessionParticipantStatus;
  }): Promise<void> {
    await this.crossNamespaceService.emitToSession({
      sessionId: params.sessionId,
      event: USER_LISTENER_EVENTS.USER_STATUS_CHANGED,
      namespace: GATEWAY_NAMESPACE.ADMIN,
      data: {
        ...params,
        timestamp: new Date().toISOString(),
        isPublicUser: params.userType === 'public',
      },
    });
  }

  async messageReceived(params: SendMessageResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.MESSAGE_RECEIVED,
      data: params,
    });
  }

  async messageEdited(params: EditMessageResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.MESSAGE_EDITED,
      data: params,
    });
  }

  async messageUnsent(params: UnsendMessageResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.MESSAGE_UNSENT,
      data: params,
    });
  }

  async messageRead(params: ReadMessageResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.MESSAGE_READ,
      data: params,
    });
  }

  async userTyping(
    params: TypingResponseDto,
    sessionId: string,
    userType: UserType,
  ): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId,
      event:
        userType === 'admin'
          ? SESSION_LISTENER_EVENTS.ADMIN_TYPING
          : SESSION_LISTENER_EVENTS.USER_TYPING,
      data: params,
    });
  }

  async userChatHistory(
    params: GetUserMessageHistoryResponseDto,
    socketId: string,
  ): Promise<void> {
    await this.crossNamespaceService.emitToSocket({
      socketId,
      event: USER_LISTENER_EVENTS.USER_CHAT_HISTORY,
      namespace: GATEWAY_NAMESPACE.USER,
      data: params,
    });
  }

  async fileUploadProgress(
    socketId: string,
    namespace: string,
    data: FileUploadProgressResponseDto,
  ): Promise<void> {
    await this.crossNamespaceService.emitToSocket({
      socketId,
      event: UPLOAD_FILE_LISTENER_EVENTS.FILE_UPLOAD_PROGRESS,
      namespace,
      data,
    });
  }

  async fileUploadComplete(
    socketId: string,
    namespace: string,
    data: CompleteFileUploadResponseDto,
  ): Promise<void> {
    await this.crossNamespaceService.emitToSocket({
      socketId,
      event: UPLOAD_FILE_LISTENER_EVENTS.FILE_UPLOAD_COMPLETED,
      namespace,
      data,
    });
  }

  async endChatPrompt(params: EndChatPromptDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.END_CHAT_PROMPT,
      data: params,
    });
  }

  async endChatResponse(params: EndChatResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.END_CHAT_RESPONSE,
      data: params,
    });
  }

  async sessionClosed(params: SessionClosedDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.SESSION_CLOSED,
      data: params,
    });
  }

  async userNameUpdated(params: EditUserNameResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.USER_NAME_UPDATED,
      data: params,
    });
  }

  async unreadCountUpdated(params: GetUnreadCountResponseDto): Promise<void> {
    await this.crossNamespaceService.emitToSessionAllNamespaces({
      sessionId: params.sessionId,
      event: SESSION_LISTENER_EVENTS.UNREAD_COUNT_UPDATED,
      data: params,
    });
  }

  async sendUnreadCountUpdate(sessionId: string): Promise<void> {
    const unreadCount =
      await this.messageManagementService.getUnreadMessageCount(sessionId);

    await this.unreadCountUpdated({
      sessionId,
      unreadCount,
      isInitial: false,
      timestamp: new Date().toISOString(),
    });
  }
}
