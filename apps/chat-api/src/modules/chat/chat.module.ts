import { Module } from '@nestjs/common';
import {
  DatabaseService as CommonDatabaseService,
  PublicUserLoggedInformationRepository,
} from '@blackjet/common';

import { ConnectionHandler } from './application/handlers/connection.handler';
import { FileUploadHandler } from './application/handlers/file-upload.handler';
import { MessageHandler } from './application/handlers/message.handler';
import { SessionHandler } from './application/handlers/session.handler';
import { TypingHandler } from './application/handlers/typing.handler';
import { AdminAvailabilityUseCase } from './application/use-cases/admin-availability/admin-availability.use-case';
import { AdminDisconnectionUseCase } from './application/use-cases/admin-disconnection/admin-disconnection.use-case';
import { AdminUpdateStatusUseCase } from './application/use-cases/admin-update-status/admin-update-status.use-case';
import { CompleteFileUploadUseCase } from './application/use-cases/complete-file-upload/complete-file-upload.use-case';
import { EditMessageUseCase } from './application/use-cases/edit-message/edit-message.use-case';
import { EndChatSessionUseCase } from './application/use-cases/end-chat-session/end-chat-session.use-case';
import { GetAdminChatHistoryUseCase } from './application/use-cases/get-admin-chat-history/get-admin-chat-history.use-case';
import { GetAdminSessionListUseCase } from './application/use-cases/get-admin-session-list/get-admin-session-list.use-case';
import { GetAdminStatsUseCase } from './application/use-cases/get-admin-stats/get-admin-stats.use-case';
import { GetAvailableAdminUseCase } from './application/use-cases/get-available-admins/get-available-admins.use-case';
import { GetUserMessageHistoryUseCase } from './application/use-cases/get-user-message-history/get-user-message-history.use-case';
import { InitializeChatPublicUseCase } from './application/use-cases/initialize-chat-public/initialize-chat-public.use-case';
import { InitializeChatUserUseCase } from './application/use-cases/initialize-chat-user/initialize-chat-user.use-case';
import { ReadMessageUseCase } from './application/use-cases/read-message/read-message.use-case';
import { RespondToEndChatUseCase } from './application/use-cases/respond-to-end-chat/respond-to-end-chat.use-case';
import { SendMessageUseCase } from './application/use-cases/send-message/send-message.use-case';
import { UnsendMessageUseCase } from './application/use-cases/unsend-message/unsend-message.use-case';
import { UploadFileChunkUseCase } from './application/use-cases/upload-file-chunk/upload-file-chunk.use-case';
import { UserDisconnectionUseCase } from './application/use-cases/user-disconnection/user-disconnection.use-case';
import { UserTypingUseCase } from './application/use-cases/user-typing/user-typing.use-case';
import { UserUpdateStatusUseCase } from './application/use-cases/user-update-status/user-update-status.use-case';
import { LastSeenInterceptor } from './infrastructure/interceptors/last-seen.interceptor';
import { AppVariableRepository } from './infrastructure/repositories/app-variable.repository';
import { ChatFileValidationRepository } from './infrastructure/repositories/chat-file-validation.repository';
import { MessageAttachmentRepository } from './infrastructure/repositories/message-attachment.repository';
import { MessageReadReceiptRepository } from './infrastructure/repositories/message-read-receipt.repository';
import { MessageRepository } from './infrastructure/repositories/message.repository';
import { S3FileRepository } from './infrastructure/repositories/s3-file.repository';
import { SessionEventRepository } from './infrastructure/repositories/session-event.repository';
import { AdminAvailabilityService } from './infrastructure/services/admin-availability.service';
import { AdminEmitEventService } from './infrastructure/services/admin-emit-event.service';
import { AdminSessionManagementService } from './infrastructure/services/admin-session-management.service';
import { AttachmentUrlService } from './infrastructure/services/attachment-url.service';
import { BroadcastSessionListService } from './infrastructure/services/broadcast-session-list.service';
import { DeviceMetadataProcessorService } from './infrastructure/services/device-metadata-processor.service';
import { FileChunkManagerService } from './infrastructure/services/file-chunk-manager.service';
import { FileUploadService } from './infrastructure/services/file-upload.service';
import { FileValidationService } from './infrastructure/services/file-validation.service';
import { HistoryManagementService } from './infrastructure/services/history-management.service';
import { MessageManagementService } from './infrastructure/services/message-management.service';
import { SessionEventTrackingService } from './infrastructure/services/session-event-tracking.service';
import { SessionRoomService } from './infrastructure/services/session-room.service';
import { TypingIndicatorService } from './infrastructure/services/typing-indicator.service';
import { UserEmitEventService } from './infrastructure/services/user-emit-event.service';
import { ValidationService } from './infrastructure/services/validation.service';
import { WorkingHoursService } from './infrastructure/services/working-hours.service';
import { ChatAdminGateway } from './presentation/gateways/admin.gateway';
import { EditUserNameUseCase } from './application/use-cases/edit-user-name/edit-user-name.use-case';
import { GetUnreadCountUseCase } from './application/use-cases/get-unread-count/get-unread-count.use-case';
import { AddAdminToSessionUseCase } from './application/use-cases/add-admin-to-session/add-admin-to-session.use-case';
import { PushNotificationService } from './infrastructure/services/push-notification.service';
import { ShutdownService } from './infrastructure/services/shutdown.service';
import { AutoEndInactiveSessionsUseCase } from './application/use-cases/auto-end-inactive-sessions/auto-end-inactive-sessions.use-case';
import { AutoEndInactiveSessionsScheduler } from './infrastructure/schedulers/auto-end-inactive-sessions.scheduler';
import { SupervisorService } from './infrastructure/services/supervisor.service';
import { GetSupervisorSessionListUseCase } from './application/use-cases/get-supervisor-session-list/get-supervisor-session-list.use-case';

import { InitiationHandler } from '~/modules/chat/application/handlers/initiation.handler';
import { AdminInitUseCase } from '~/modules/chat/application/use-cases/admin-init/admin-init.use-case';
import { AdminChatStatusRepository } from '~/modules/chat/infrastructure/repositories/admin-chat-status.repository';
import { AdminRoleRepository } from '~/modules/chat/infrastructure/repositories/admin-role.repository';
import { AdminRepository } from '~/modules/chat/infrastructure/repositories/admin.repository';
import { RoleFeatureAccessRepository } from '~/modules/chat/infrastructure/repositories/role-feature-access.repository';
import { SessionParticipantRepository } from '~/modules/chat/infrastructure/repositories/session-participant.repository';
import { SessionRepository } from '~/modules/chat/infrastructure/repositories/session.repository';
import { UserRepository } from '~/modules/chat/infrastructure/repositories/user.repository';
import { AdminPermissionService } from '~/modules/chat/infrastructure/services/admin-permission.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SessionMetricsService } from '~/modules/chat/infrastructure/services/session-metrics.service';
import { ChatUserGateway } from '~/modules/chat/presentation/gateways/user.gateway';
import { S3Module } from '~/shared/infrastructure/s3/s3.module';
import { SharedModule } from '~/shared/shared.module';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Module({
  imports: [SharedModule, S3Module],
  providers: [
    // Common
    {
      provide: CommonDatabaseService,
      useExisting: DatabaseService,
    },

    // Gateways
    ChatUserGateway,
    ChatAdminGateway,

    // Handlers
    InitiationHandler,
    ConnectionHandler,
    MessageHandler,
    TypingHandler,
    SessionHandler,
    FileUploadHandler,

    // Use cases
    AdminInitUseCase,
    InitializeChatPublicUseCase,
    InitializeChatUserUseCase,
    AdminDisconnectionUseCase,
    UserDisconnectionUseCase,
    SendMessageUseCase,
    EditMessageUseCase,
    UnsendMessageUseCase,
    UserTypingUseCase,
    ReadMessageUseCase,
    UserUpdateStatusUseCase,
    AdminUpdateStatusUseCase,
    GetUserMessageHistoryUseCase,
    GetAdminSessionListUseCase,
    GetAdminChatHistoryUseCase,
    UploadFileChunkUseCase,
    CompleteFileUploadUseCase,
    EndChatSessionUseCase,
    RespondToEndChatUseCase,
    AdminAvailabilityUseCase,
    GetAdminStatsUseCase,
    GetAvailableAdminUseCase,
    EditUserNameUseCase,
    GetUnreadCountUseCase,
    AddAdminToSessionUseCase,
    AutoEndInactiveSessionsUseCase,
    GetSupervisorSessionListUseCase,

    // Repositories
    AdminChatStatusRepository,
    AdminRoleRepository,
    AdminRepository,
    RoleFeatureAccessRepository,
    SessionParticipantRepository,
    SessionRepository,
    UserRepository,
    AppVariableRepository,
    SessionEventRepository,
    MessageRepository,
    MessageReadReceiptRepository,
    MessageAttachmentRepository,
    ChatFileValidationRepository,
    S3FileRepository,
    {
      provide: 'IPublicUserLoggedInformationRepository',
      useClass: PublicUserLoggedInformationRepository,
    },

    // Services
    AdminPermissionService,
    PresenceService,
    SessionManagementService,
    SessionMetricsService,
    AdminAvailabilityService,
    DeviceMetadataProcessorService,
    SessionEventTrackingService,
    WorkingHoursService,
    AdminEmitEventService,
    UserEmitEventService,
    SessionRoomService,
    MessageManagementService,
    ValidationService,
    TypingIndicatorService,
    HistoryManagementService,
    AdminSessionManagementService,
    BroadcastSessionListService,
    AttachmentUrlService,
    FileChunkManagerService,
    FileUploadService,
    FileValidationService,
    PushNotificationService,
    ShutdownService,
    SupervisorService,

    // Schedulers
    AutoEndInactiveSessionsScheduler,

    // Interceptors
    LastSeenInterceptor,
  ],
})
export class ChatModule {}
