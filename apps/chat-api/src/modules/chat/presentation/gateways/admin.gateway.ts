import { AdminOnly, MultiWebSocketAuthGuard } from '@blackjet/auth';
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
import { GATEWAY_NAMESPACE } from '../../domain/constants/chat.constants';
import { UpdateLastSeen } from '../../infrastructure/decorators/update-last-seen.decorator';
import {
  AdminUpdateStatusRequestDto,
  adminUpdateStatusRequestSchema,
  AdminUpdateStatusResponseDto,
} from '../dtos/admin-update-status.dto';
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
  EndChatSessionRequestDto,
  endChatSessionRequestSchema,
  EndChatSessionResponseDto,
} from '../dtos/enc-chat-session.dto';
import {
  GetAdminChatHistoryRequestDto,
  getAdminChatHistoryRequestSchema,
  GetAdminChatHistoryResponseDto,
} from '../dtos/get-admin-chat-history.dto';
import {
  GetAdminSessionListRequestDto,
  getAdminSessionListRequestSchema,
  GetAdminSessionListResponseDto,
} from '../dtos/get-admin-session-list.dto';
import {
  ReadMessageRequestDto,
  readMessageRequestSchema,
  ReadMessageResponseDto,
} from '../dtos/read-message.dto';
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
import { GetAdminStatsResponseDto } from '../dtos/get-admin-stats.dto';
import {
  GetAvailableAdminRequestDto,
  getAvailableAdminRequestSchema,
  GetAvailableAdminResponseDto,
} from '../dtos/get-available-admin.dto';
import {
  EditUserNameRequestDto,
  editUserNameRequestSchema,
  EditUserNameResponseDto,
} from '../dtos/edit-user-name.dto';
import {
  AddAdminToSessionRequestDto,
  addAdminToSessionRequestSchema,
  AddAdminToSessionResponseDto,
} from '../dtos/add-admin-to-session.dto';
import { ShutdownService } from '../../infrastructure/services/shutdown.service';
import {
  GetSupervisorSessionListRequestDto,
  getSupervisorSessionListRequestSchema,
  GetSupervisorSessionListResponseDto,
} from '../dtos/get-supervisor-session-list.dto';

import { BaseChatGateway } from './base.gateway';

import { InitiationHandler } from '~/modules/chat/application/handlers/initiation.handler';
import {
  ADMIN_EMIT_EVENTS,
  SESSION_EMIT_EVENTS,
  UPLOAD_FILE_EMIT_EVENTS,
} from '~/modules/chat/domain/constants/event.constants';
import { AdminInitResponseDto } from '~/modules/chat/presentation/dtos/admin-init.dto';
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
  namespace: GATEWAY_NAMESPACE.ADMIN,
  cors: {
    origin: '*',
    credentials: true,
  },
})
export class ChatAdminGateway extends BaseChatGateway {
  protected readonly namespace = GATEWAY_NAMESPACE.ADMIN;
  protected readonly userType = 'admin';

  constructor(
    redisPropagator: RedisPropagatorService,
    shutdownService: ShutdownService,
    private readonly initiationHandler: InitiationHandler,
    private readonly connectionHandler: ConnectionHandler,
    private readonly messageHandler: MessageHandler,
    private readonly typingHandler: TypingHandler,
    private readonly sessionHandler: SessionHandler,
    private readonly fileUploadHandler: FileUploadHandler,
  ) {
    super(redisPropagator, shutdownService);
  }

  protected async onClientConnect(client: AuthenticatedSocket): Promise<void> {
    this.logger.info(`Admin client connecting: ${client.id}`, {
      userId: client.data?.user?.id,
    });

    await this.joinRoom(client, 'admins');

    this.logger.info(
      `Admin client connected successfully: ${client.id}`,
      client.data,
    );
  }

  protected async onClientDisconnect(
    client: AuthenticatedSocket,
    reason?: string,
  ): Promise<void> {
    this.logger.info(`Admin client disconnecting: ${client.id}`, {
      userId: client.data?.user?.id,
    });

    // Handle admin disconnection
    await this.connectionHandler.adminDisconnection(
      client.id,
      client.data?.user?.id,
      reason,
    );

    await this.leaveRoom(client, 'admins');

    this.logger.info(`Admin client disconnected: ${client.id}`);
  }

  @UseGuards(MultiWebSocketAuthGuard)
  @SubscribeMessage(ADMIN_EMIT_EVENTS.ADMIN_INIT)
  async handleAdminInit(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<AdminInitResponseDto> {
    return await this.initiationHandler.adminInit(
      client,
      client.data?.user?.id,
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
  @UpdateLastSeen({ includeSession: true })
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
  @UpdateLastSeen({ includeSession: false })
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

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.ADMIN_STATUS_CHANGE)
  async handleUpdateStatus(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(adminUpdateStatusRequestSchema))
    data: AdminUpdateStatusRequestDto,
  ): Promise<AdminUpdateStatusResponseDto> {
    return await this.connectionHandler.adminUpdateStatus(
      data,
      client,
      client.data.user.id,
    );
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.GET_ADMIN_SESSION_LIST)
  async handleGetAdminSessionList(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getAdminSessionListRequestSchema))
    data: GetAdminSessionListRequestDto,
  ): Promise<GetAdminSessionListResponseDto> {
    return await this.sessionHandler.getAdminSessionList(
      data,
      client.data.user.id,
    );
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.GET_ADMIN_CHAT_HISTORY)
  async handleGetAdminChatHistory(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getAdminChatHistoryRequestSchema))
    data: GetAdminChatHistoryRequestDto,
  ): Promise<GetAdminChatHistoryResponseDto> {
    return await this.messageHandler.getAdminChatHistory(
      data,
      client.id,
      client.data.user.id,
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

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(SESSION_EMIT_EVENTS.END_CHAT_SESSION)
  async handleEndChatSession(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(endChatSessionRequestSchema))
    data: EndChatSessionRequestDto,
  ): Promise<EndChatSessionResponseDto> {
    return await this.sessionHandler.endChatSession(data, client.data.user.id);
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.GET_ADMIN_STATS)
  async handleGetAdminStats(
    @ConnectedSocket() client: AuthenticatedSocket,
  ): Promise<GetAdminStatsResponseDto> {
    return await this.connectionHandler.getAdminStats(client.data.user.id);
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.GET_AVAILABLE_ADMINS)
  async handleGetAvailableAdmins(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getAvailableAdminRequestSchema))
    data: GetAvailableAdminRequestDto,
  ): Promise<GetAvailableAdminResponseDto> {
    return await this.connectionHandler.getAvailableAdmins(data);
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.EDIT_USER_NAME)
  async handleEditUserName(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(editUserNameRequestSchema))
    data: EditUserNameRequestDto,
  ): Promise<EditUserNameResponseDto> {
    return await this.sessionHandler.editUserName(data, client.data.user.id);
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.ADD_ADMIN_TO_SESSION)
  async handleAddAdminToSession(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(addAdminToSessionRequestSchema))
    data: AddAdminToSessionRequestDto,
  ): Promise<AddAdminToSessionResponseDto> {
    return await this.sessionHandler.addAdminToSession(
      data,
      client.data.user.id,
    );
  }

  @AdminOnly()
  @UseGuards(MultiWebSocketAuthGuard)
  @UpdateLastSeen()
  @SubscribeMessage(ADMIN_EMIT_EVENTS.GET_SUPERVISOR_SESSION_LIST)
  async handleGetSupervisorSessionList(
    @ConnectedSocket() client: AuthenticatedSocket,
    @WsBody(new WebSocketValidationPipe(getSupervisorSessionListRequestSchema))
    data: GetSupervisorSessionListRequestDto,
  ): Promise<GetSupervisorSessionListResponseDto> {
    return await this.sessionHandler.getSupervisorSessionList(
      data,
      client.data.user.id,
    );
  }
}
