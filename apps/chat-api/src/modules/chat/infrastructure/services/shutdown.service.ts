import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminDisconnectionUseCase } from '~/modules/chat/application/use-cases/admin-disconnection/admin-disconnection.use-case';
import { UserDisconnectionUseCase } from '~/modules/chat/application/use-cases/user-disconnection/user-disconnection.use-case';
import { USER_TYPE } from '~/modules/chat/domain/constants/chat.constants';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';

@Injectable()
export class ShutdownService {
  private readonly logger = new Logger(ShutdownService.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly adminDisconnectionUseCase: AdminDisconnectionUseCase,
    private readonly userDisconnectionUseCase: UserDisconnectionUseCase,
  ) {}

  /**
   * Handle application shutdown logic
   * - Disconnect all active admins using the admin disconnection flow
   * - Disconnect all active users/public users using the user disconnection flow
   * - This ensures consistent cleanup whether clients disconnect individually or during shutdown
   */
  async handleShutdown(): Promise<void> {
    this.logger.info('Starting graceful chat gateway shutdown...');

    try {
      // Get all active presences
      const allPresences = await this.presenceService.getAllActivePresences();

      if (allPresences.length === 0) {
        this.logger.info('No active presences to clean up during shutdown');
        return;
      }

      this.logger.info(
        `Found ${allPresences.length} active presences to disconnect during shutdown`,
      );

      // Separate admins from users/public users
      const adminPresences = allPresences.filter(
        (p) => p.userType === USER_TYPE.ADMIN,
      );
      const userPresences = allPresences.filter(
        (p) => p.userType !== USER_TYPE.ADMIN,
      );

      this.logger.debug('Presence breakdown for shutdown', {
        totalPresences: allPresences.length,
        admins: adminPresences.length,
        users: userPresences.length,
      });

      // Handle admin disconnections first
      // This ensures sessions are properly reassigned or unassigned
      if (adminPresences.length > 0) {
        this.logger.info(
          `Disconnecting ${adminPresences.length} admin(s) during shutdown...`,
        );

        const adminDisconnectionPromises = adminPresences.map(
          async (presence) => {
            try {
              await this.adminDisconnectionUseCase.execute(
                presence.socketId || 'shutdown',
                presence.userId,
                'server_shutdown',
              );
              this.logger.debug(
                `Admin ${presence.userId} disconnected successfully`,
              );
            } catch (error) {
              this.logger.error(
                `Failed to disconnect admin ${presence.userId} during shutdown`,
                {
                  error,
                },
              );
            }
          },
        );

        await Promise.allSettled(adminDisconnectionPromises);
        this.logger.info('All admin disconnections completed');
      }

      // Handle user/public user disconnections
      if (userPresences.length > 0) {
        this.logger.info(
          `Disconnecting ${userPresences.length} user(s) during shutdown...`,
        );

        const userDisconnectionPromises = userPresences.map(
          async (presence) => {
            try {
              await this.userDisconnectionUseCase.execute(
                presence.socketId || 'shutdown',
                presence.userId,
                presence.userType,
                'server_shutdown',
              );
              this.logger.debug(
                `User ${presence.userId} disconnected successfully`,
              );
            } catch (error) {
              this.logger.error(
                `Failed to disconnect user ${presence.userId} during shutdown`,
                {
                  error,
                },
              );
            }
          },
        );

        await Promise.allSettled(userDisconnectionPromises);
        this.logger.info('All user disconnections completed');
      }

      this.logger.info('Chat gateway shutdown handling completed successfully');
    } catch (error) {
      this.logger.error('Error during chat gateway shutdown', { error });
      throw error;
    }
  }
}
