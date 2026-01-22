import { MultiWebSocketAuthGuard, PublicOnly, UserOnly } from '@blackjet/auth';
import {
  Injectable,
  UseFilters,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import {
  ConnectedSocket,
  SubscribeMessage,
  WebSocketGateway,
} from '@nestjs/websockets';

import { ConnectionHandler } from '../../application/handlers/connection.handler';
import { FileUploadHandler } from '../../application/handlers/file-upload.handler';
import { MessageHandler } from '../../application/handlers/message.handler';
import { SessionHandler } from '../../application/handlers/session.handler';
import { TypingHandler } from '../../application/handlers/typing.handler';
import { UpdateLastSeen } from '../../infrastructure/decorators/update-last-seen.decorator';
import { AdminAvailabilityResponseDto } from '../dtos/admin-availability.dto';
import {
  CompleteFileUploadRequestDto,
  completeFileUploadRequestSchema,
  CompleteFileUploadResponseDto,
} from '../dtos/complete-file-upload.dto';
import {
  EditMessageRequestDto,
  editMessageRequestSchema,
  EditMessageResponseDto,
} from '../dtos/edit-message.dto';
import {
  GetUserMessageHistoryRequestDto,
  getUserMessageHistoryRequestSchema,
  GetUserMessageHistoryResponseDto,
} from '../dtos/get-user-message-history.dto';
import { InitializeChatUserResponseDto } from '../dtos/initialize-chat-user.dto';
import {
  ReadMessageRequestDto,
  readMessageRequestSchema,
  ReadMessageResponseDto,
} from '../dtos/read-message.dto';
import {
  RespondEndChatRequestDto,
  respondEndChatRequestSchema,
  RespondEndChatResponseDto,
} from '../dtos/respond-end-chat.dto';
import {
  SendMessageRequestDto,
  sendMessageRequestSchema,
  SendMessageResponseDto,
} from '../dtos/send-message.dto';
import {
  TypingRequestDto,
  typingRequestSchema,
  TypingResponseDto,
} from '../dtos/typing.dto';
import {
  UnsendMessageRequestDto,
  unsendMessageRequestSchema,
  UnsendMessageResponseDto,
} from '../dtos/unsend-message.dto';
import {
  UploadFileChunkRequestDto,
  uploadFileChunkRequestSchema,
  UploadFileChunkResponseDto,
} from '../dtos/upload-file-chunk.dto';
import {
  UserUpdateStatusRequestDto,
  userUpdateStatusRequestSchema,
  UserUpdateStatusResponseDto,
} from '../dtos/user-update-status.dto';
import {
  GetUnreadCountRequestDto,
  getUnreadCountRequestSchema,
  GetUnreadCountResponseDto,
} from '../dtos/get-unread-count.dto';
import { ShutdownService } from '../../infrastructure/services/shutdown.service';

import { BaseChatGateway } from './base.gateway';

import { InitiationHandler } from '~/modules/chat/application/handlers/initiation.handler';
import { GATEWAY_NAMESPACE } from '~/modules/chat/domain/constants/chat.constants';
import {
  SESSION_EMIT_EVENTS,
  UPLOAD_FILE_EMIT_EVENTS,
  USER_EMIT_EVENTS,
} from '~/modules/chat/domain/constants/event.constants';
import {
  InitializeChatPublicRequestDto,
  initializeChatPublicRequestSchema,
  InitializeChatPublicResponseDto,
} from '~/modules/chat/presentation/dtos/initialize-chat-public.dto';
import { WsBody } from '~/shared/common/decorators/websocket-body.decorator';
import { WebSocketExceptionFilter } from '~/shared/common/filters/websocket.filter';
import { WebSocketValidationPipe } from '~/shared/common/validations/websocket.validation';
import { RedisPropagatorInterceptor } from '~/shared/infrastructure/redis-propagator/redis-propagator.interceptor';
import { RedisPropagatorService } from '~/shared/infrastructure/redis-propagator/redis-propagator.service';
import { AuthenticatedSocket } from '~/shared/infrastructure/socket-state/socket-state.adapter';

@Injectable()
@UseInterceptors(RedisPropagatorInterceptor)
@UseFilters(WebSocketExceptionFilter)
@WebSocketGateway({
  namespace: GATEWAY_NAMESPACE.USER,
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class ChatUserGateway extends BaseChatGateway {
  protected readonly namespace = GATEWAY_NAMESPACE.USER;
  protected readonly userType = 'user';

  constructor(
    redisPropagator: RedisPropagatorService,
    shutdownService: ShutdownService,
    private readonly initiationHandler: InitiationHandler,
    private readonly connectionHandler: ConnectionHandler,
    private readonly messageHandler: MessageHandler,
    private readonly typingHandler: TypingHandler,
    private readonly fileUploadHandler: FileUploadHandler,
    private readonly sessionHandler: SessionHandler,
  ) {
    super(redisPropagator, shutdownService);
  }

  protected async onClientConnect(client: AuthenticatedSocket): Promise<void> {
    this.logger.info(`User client connecting: ${client.id}`, {
      userId: client.data?.user?.id,
      type: client?.data?.user?.type,
    });

    await this.joinRoom(client, 'users');

    this.logger.info(
      `User client connected successfully: ${client.id}`,
      client.data,
    );
  }

  protected async onClientDisconnect(
    client: AuthenticatedSocket,
    reason?: string,
  ): Promise<void> {
    this.logger.info(`User client disconnecting: ${client.id}`, {
      userId: client.data?.user?.id,
    });

    await this.connectionHandler.userDisconnection(
      client.id,
      client.data.user.id,
      client.data.user.type,
      reason,
    );

    await this.leaveRoom(client, 'users');

    this.logger.info(`User client disconnected: ${client.id}`);
  }

  @PublicOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @SubscribeMessage(USER_EMIT_EVENTS.INITIALIZE_CHAT_PUBLIC)
  async handleInitializeChatPublic(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(initializeChatPublicRequestSchema))
    data: InitializeChatPublicRequestDto,
  ): Promise<InitializeChatPublicResponseDto> {
    const metadata = {
      userAgent: client.handshake.headers['user-agent'],
      ipAddress: client.handshake.address,
      ...data.metadata,
    };

    return await this.initiationHandler.initializeChatPublic(
      client,
      client.data.user.id,
      metadata,
    );
  }

  @UserOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @SubscribeMessage(USER_EMIT_EVENTS.INITIALIZE_CHAT)
  async handleInitializeChat(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<InitializeChatUserResponseDto> {
    return this.initiationHandler.initializeChatUser(
      client,
      client.data.user.id,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen({ includeSession: true })
  @SubscribeMessage(SESSION_EMIT_EVENTS.SEND_MESSAGE)
  async handleSendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(sendMessageRequestSchema))
    data: SendMessageRequestDto,
  ): Promise<SendMessageResponseDto> {
    return await this.messageHandler.sendMessage(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.EDIT_MESSAGE)
  async handleEditMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(editMessageRequestSchema))
    data: EditMessageRequestDto,
  ): Promise<EditMessageResponseDto> {
    return await this.messageHandler.editMessage(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.UNSEND_MESSAGE)
  async handleUnsendMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(unsendMessageRequestSchema))
    data: UnsendMessageRequestDto,
  ): Promise<UnsendMessageResponseDto> {
    return await this.messageHandler.unsendMessage(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.TYPING_START)
  async handleTypingStart(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(typingRequestSchema))
    data: TypingRequestDto,
  ): Promise<TypingResponseDto> {
    return await this.typingHandler.userTyping(
      { ...data, isTyping: true },
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.TYPING_STOP)
  async handleTypingStop(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(typingRequestSchema))
    data: TypingRequestDto,
  ): Promise<TypingResponseDto> {
    return await this.typingHandler.userTyping(
      { ...data, isTyping: false },
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.MESSAGE_READ)
  async handleReadMessage(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(readMessageRequestSchema))
    data: ReadMessageRequestDto,
  ): Promise<ReadMessageResponseDto> {
    return await this.messageHandler.readMessage(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.MESSAGE_READ_ALL)
  async handleReadAllMessages(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(readMessageRequestSchema))
    data: ReadMessageRequestDto,
  ): Promise<ReadMessageResponseDto> {
    return await this.messageHandler.readMessage(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(USER_EMIT_EVENTS.UPDATE_STATUS)
  async handleUpdateStatus(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(userUpdateStatusRequestSchema))
    data: UserUpdateStatusRequestDto,
  ): Promise<UserUpdateStatusResponseDto> {
    return await this.connectionHandler.userUpdateStatus(
      data,
      client.id,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(USER_EMIT_EVENTS.GET_MESSAGE_HISTORY)
  async handleGetMessageeHistory(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getUserMessageHistoryRequestSchema))
    data: GetUserMessageHistoryRequestDto,
  ): Promise<GetUserMessageHistoryResponseDto> {
    return await this.messageHandler.getMessageHistory(
      data,
      client.id,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(UPLOAD_FILE_EMIT_EVENTS.UPLOAD_FILE_CHUNK)
  async handleUploadFileChunk(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(uploadFileChunkRequestSchema))
    data: UploadFileChunkRequestDto,
  ): Promise<UploadFileChunkResponseDto> {
    return await this.fileUploadHandler.uploadFileChunk(
      data,
      client.id,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(UPLOAD_FILE_EMIT_EVENTS.COMPLETE_FILE_UPLOAD)
  async handleCompleteFileUpload(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(completeFileUploadRequestSchema))
    data: CompleteFileUploadRequestDto,
  ): Promise<CompleteFileUploadResponseDto> {
    return await this.fileUploadHandler.completeFileUpload(
      data,
      client.id,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.RESPOND_TO_END_CHAT)
  async handleRespondToEndChat(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(respondEndChatRequestSchema))
    data: RespondEndChatRequestDto,
  ): Promise<RespondEndChatResponseDto> {
    return await this.sessionHandler.respondToEndChat(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.ADMIN_AVAILABILITY)
  async handleAdminAvailability(): Promise<AdminAvailabilityResponseDto> {
    return await this.sessionHandler.adminAvailability();
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(USER_EMIT_EVENTS.GET_UNREAD_COUNT)
  async getUnreadCount(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getUnreadCountRequestSchema))
    data: GetUnreadCountRequestDto,
  ): Promise<GetUnreadCountResponseDto> {
    return await this.messageHandler.getUnreadCount(
      data,
      client.data.user.id,
      client.data.user.type,
    );
  }
}
