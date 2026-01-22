import { UserType } from '@blackjet/auth';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  MESSAGE_TYPE,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import {
  ADMIN_LISTENER_EVENTS,
  SESSION_LIST_UPDATE_TYPE,
  SESSION_LISTENER_EVENTS,
  USER_LISTENER_EVENTS,
} from '~/modules/chat/domain/constants/event.constants';
import { SUCCESS_MESSAGE } from '~/modules/chat/domain/constants/message.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import {
  AttachmentUrlOutput,
  AttachmentUrlService,
} from '~/modules/chat/infrastructure/services/attachment-url.service';
import { MessageManagementService } from '~/modules/chat/infrastructure/services/message-management.service';
import { PushNotificationService } from '~/modules/chat/infrastructure/services/push-notification.service';
import { SessionEventTrackingService } from '~/modules/chat/infrastructure/services/session-event-tracking.service';
import { SessionManagementService } from '~/modules/chat/infrastructure/services/session-management.service';
import { SupervisorService } from '~/modules/chat/infrastructure/services/supervisor.service';
import { UserEmitEventService } from '~/modules/chat/infrastructure/services/user-emit-event.service';
import { ValidationService } from '~/modules/chat/infrastructure/services/validation.service';
import {
  SendMessageRequestDto,
  SendMessageResponseDto,
} from '~/modules/chat/presentation/dtos/send-message.dto';
import { TransactionManagerService } from '~/shared/infrastructure/database/transaction-manager.service';

@Injectable()
export class SendMessageUseCase {
  private readonly logger = new Logger(SendMessageUseCase.name);

  constructor(
    private readonly transactionManager: TransactionManagerService,
    private readonly messageManagementService: MessageManagementService,
    private readonly userEmitEventService: UserEmitEventService,
    private readonly sessionEventTrackingService: SessionEventTrackingService,
    private readonly validationService: ValidationService,
    private readonly sessionManagementService: SessionManagementService,
    private readonly adminEmitEventService: AdminEmitEventService,
    private readonly attachmentUrlService: AttachmentUrlService,
    private readonly pushNotificationService: PushNotificationService,
  ) {}

  /**
   * Sends a message from a user.
   * - Validate the session
   * - If public user, validate working hours and online admins
   * - Track the message sending event
   * - If the session is unassigned, then assign to the available admin if any (for authenticated users)
   * - Emit the message to relevant parties
   */
  async execute(
    payload: SendMessageRequestDto,
    userId: string,
    userType: UserType,
  ): Promise<SendMessageResponseDto> {
    this.logger.info(
      `Executing send message for userId: ${userId}, userType: ${userType}`,
      {
        payload,
      },
    );

    const presence = await this.validationService.validateUser(
      userId,
      userType,
      payload.sessionId,
    );
    if (presence.userType === USER_TYPE.ADMIN) {
      await this.validationService.validateMessageThreshold(payload.sessionId);
    }

    this.logger.info(
      `User presence for userId: ${userId}, userType: ${userType}`,
      {
        presence,
      },
    );

    const { message, attachments } = await this.transactionManager.execute(
      undefined,
      async (tx) => {
        const message = await this.messageManagementService.sendMessage(
          payload,
          userId,
          userType,
          tx,
        );

        let attachments: AttachmentUrlOutput[] = [];
        if (payload.attachmentIds && payload?.attachmentIds?.length > 0) {
          this.logger.debug(`Message has attachments, processing URLs`, {
            attachmentIds: payload.attachmentIds,
          });

          attachments = await this.attachmentUrlService.generateSignedUrls(
            payload.attachmentIds,
            tx,
          );
        }

        this.logger.debug(`Message sent`, { message, attachments });

        await this.sessionEventTrackingService.trackMessageSent(
          {
            sessionId: payload.sessionId,
            messageId: message.id,
            senderId: userId,
            senderName: presence.name,
            senderType: userType,
            content: message.content ?? '',
            messageType:
              attachments.length > 0
                ? MESSAGE_TYPE.ATTACHMENT
                : MESSAGE_TYPE.TEXT,
          },
          tx,
        );

        // If the session is unassigned, assign to available admin (for authenticated users)
        if (userType === 'user') {
          const assignedAdmins =
            await this.sessionManagementService.getAssignedAdminsForSession(
              payload.sessionId,
            );

          this.logger.debug(`Assigned admins for session`, {
            sessionId: payload.sessionId,
            assignedAdmins,
          });

          if (assignedAdmins.length === 0) {
            this.logger.info(
              `Session has no assigned admin, attempting to assign available admin`,
              {
                sessionId: payload.sessionId,
              },
            );

            const assignedAdmin =
              await this.sessionManagementService.assignSessionToAdmin(
                { sessionId: payload.sessionId },
                tx,
              );

            if (assignedAdmin) {
              this.logger.info(`Assigned available admin to session`, {
                sessionId: payload.sessionId,
                adminId: assignedAdmin.userId,
              });
            } else {
              this.logger.info(`No available admin to assign to session`, {
                sessionId: payload.sessionId,
              });
            }
          }
        }

        return { message, attachments };
      },
    );

    this.logger.debug(`Preparing response for sent message`, {
      message,
      attachments,
    });

    const response: SendMessageResponseDto = {
      messageId: message.id,
      sessionId: payload.sessionId,
      senderId: userId,
      senderType: userType,
      senderName: presence.name,
      content: message.content ?? '',
      type: message.messageType,
      status: message.status,
      createdAt: message.createdAt?.toISOString() ?? new Date().toISOString(),
      isPublicUser: userType === USER_TYPE.PUBLIC,
      attachments: attachments.map((att) => ({
        ...att,
        url: att.url ?? '',
        s3FileId: att.id,
      })),
    };

    await this.userEmitEventService.messageReceived(response);
    await this.userEmitEventService.sendUnreadCountUpdate(payload.sessionId);
    await this.adminEmitEventService.broadcastSessionListUpdate(
      payload.sessionId,
      SESSION_LIST_UPDATE_TYPE.MESSAGE_RECEIVED,
      {
        messageId: response.messageId,
        content: response.content,
        senderType: userType,
        createdAt: response.createdAt,
      },
    );
    await this.adminEmitEventService.sendToSupervisors(
      SESSION_LISTENER_EVENTS.MESSAGE_RECEIVED,
      response,
    );

    // Send push notification to the participants
    await this.pushNotificationService.sendNotification(
      {
        content: {
          title: `${SUCCESS_MESSAGE.PUSH_NOTIFICATION_TITLE} ${presence.name}`,
          body: response.content,
        },
        data: {
          sessionId: payload.sessionId,
        },
      },
      payload.sessionId,
      userType,
    );

    this.logger.info(
      `Message send process completed for messageId: ${message.id}`,
      {
        response,
      },
    );

    return response;
  }
}
