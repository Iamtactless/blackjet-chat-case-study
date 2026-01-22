import { Logger } from '@blackjet/logger';
import { Inject, Injectable, OnModuleInit } from '@nestjs/common';
import {
  PushNotificationClient,
  SendNotificationRequest,
} from '@blackjet/push-notification';
import { UserType } from '@blackjet/auth';
import { MainDrizzleTransactionScope } from '@blackjet/database';
import { IPublicUserLoggedInformationRepository } from '@blackjet/common';

import { UserRepository } from '../repositories/user.repository';
import { AdminChatStatusRepository } from '../repositories/admin-chat-status.repository';
import { USER_TYPE } from '../../domain/constants/chat.constants';
import { SessionParticipantRepository } from '../repositories/session-participant.repository';

import { ConfigService } from '~/shared/config/config.service';
import { DatabaseService } from '~/shared/infrastructure/database/database.service';

@Injectable()
export class PushNotificationService implements OnModuleInit {
  private readonly logger = new Logger(PushNotificationService.name);
  private client: PushNotificationClient;

  constructor(
    private readonly config: ConfigService,
    private readonly database: DatabaseService,
    private readonly adminChatStatusRepository: AdminChatStatusRepository,
    private readonly userRepository: UserRepository,
    private readonly sessionParticipantRepository: SessionParticipantRepository,
    @Inject('IPublicUserLoggedInformationRepository')
    private readonly publicUserLoggedInformationRepository: IPublicUserLoggedInformationRepository,
  ) {}

  onModuleInit() {
    this.client = new PushNotificationClient({
      firebaseCredentials: {
        projectId: this.config.get('FIREBASE_PROJECT_ID'),
        clientEmail: this.config.get('FIREBASE_CLIENT_EMAIL'),
        privateKey: this.config.get('FIREBASE_PRIVATE_KEY'),
      },
      database: this.database.db,
    });
  }

  // eslint-disable-next-line max-params-no-constructor/max-params-no-constructor
  async sendNotification(
    payload: Omit<SendNotificationRequest, 'tokens'>,
    sessionId: string,
    senderType: UserType,
    userId?: string,
    tx?: MainDrizzleTransactionScope,
  ): Promise<void> {
    if (!this.client) {
      this.logger.error('Push notification client not initialized');
      return;
    }

    this.logger.info('Sending push notification');

    // Get the participants to send notification to
    const deviceTokens: string[] = [];
    if (!userId) {
      const participants =
        await this.sessionParticipantRepository.findBySessionId(sessionId, tx);
      if (participants.length === 0) {
        this.logger.warn(`No participant found for sessionId: ${sessionId}`);
        return;
      }

      for (const participant of participants) {
        if (senderType === USER_TYPE.ADMIN) {
          if (participant.userId) {
            const tokens = await this.getUserDeviceToken(
              participant.userId,
              USER_TYPE.USER,
              tx,
            );
            deviceTokens.push(...tokens);
          } else if (participant.publicUserIdentifier) {
            const tokens = await this.getUserDeviceToken(
              participant.publicUserIdentifier,
              USER_TYPE.PUBLIC,
              tx,
            );
            deviceTokens.push(...tokens);
          }
        } else {
          if (participant.adminId) {
            const tokens = await this.getUserDeviceToken(
              participant.adminId,
              USER_TYPE.ADMIN,
              tx,
            );
            deviceTokens.push(...tokens);
          }
        }
      }
    } else {
      const tokens = await this.getUserDeviceToken(userId, senderType, tx);
      deviceTokens.push(...tokens);
    }

    if (deviceTokens.length === 0) {
      this.logger.warn(
        'No device tokens found for user, skipping push notification',
        {
          sessionId,
          senderType,
          userId,
        },
      );
      return;
    }

    const result = await this.client.send({
      ...payload,
      tokens: deviceTokens,
    });
    if (result.failureCount > 0 || result.successCount === 0) {
      this.logger.error('Failed to send some push notifications', {
        sessionId,
        senderType,
        deviceTokens,
        failureCount: result.failureCount,
        successCount: result.successCount,
      });
      return;
    }

    this.logger.info('Push notification sent successfully', {
      userId,
      senderType,
      tokenCount: deviceTokens.length,
    });
  }

  private async getUserDeviceToken(
    userId: string,
    userType: UserType,
    tx?: MainDrizzleTransactionScope,
  ): Promise<string[]> {
    switch (userType) {
      case USER_TYPE.USER: {
        const tokens = await this.userRepository.findDeviceTokensByUserId(
          userId,
          tx,
        );
        return tokens;
      }
      case USER_TYPE.PUBLIC: {
        const loggedInformations =
          await this.publicUserLoggedInformationRepository.findAllByPublicUserIdentifier(
            userId,
            tx,
          );
        if (!loggedInformations || loggedInformations.length === 0) {
          return [];
        }
        return loggedInformations
          .map((info) => info.firebaseDeviceToken)
          .filter((token): token is string => !!token);
      }
      case USER_TYPE.ADMIN: {
        const admin = await this.adminChatStatusRepository.findByAdminId(
          userId,
          tx,
        );
        if (!admin) {
          return [];
        }
        return admin.firebaseDeviceToken ? [admin.firebaseDeviceToken] : [];
      }
      default:
        return [];
    }
  }
}
