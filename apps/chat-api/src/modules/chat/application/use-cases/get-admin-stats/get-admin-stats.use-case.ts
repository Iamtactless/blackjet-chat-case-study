import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import {
  SESSION_PARTICIPANT_STATUS,
  USER_TYPE,
} from '~/modules/chat/domain/constants/chat.constants';
import { AdminEmitEventService } from '~/modules/chat/infrastructure/services/admin-emit-event.service';
import { HistoryManagementService } from '~/modules/chat/infrastructure/services/history-management.service';
import { PresenceService } from '~/modules/chat/infrastructure/services/presence.service';
import {
  GetAdminChatHistoryRequestDto,
  GetAdminChatHistoryResponseDto,
} from '~/modules/chat/presentation/dtos/get-admin-chat-history.dto';
import { GetAdminStatsResponseDto } from '~/modules/chat/presentation/dtos/get-admin-stats.dto';

@Injectable()
export class GetAdminStatsUseCase {
  private readonly logger = new Logger(GetAdminStatsUseCase.name);

  constructor(private readonly presenceService: PresenceService) {}

  /**
   * Get admin status
   */
  async execute(adminId: string): Promise<GetAdminStatsResponseDto> {
    this.logger.info('Fetching admin stats', { adminId });

    const presence = await this.presenceService.getUserPresence(
      adminId,
      USER_TYPE.ADMIN,
    );
    if (!presence) {
      this.logger.warn('No presence data found for admin', { adminId });
      return {
        success: true,
        message: 'No presence data found',
        stats: {
          activeSessionCount: 0,
          onlineAdminCount: 0,
          status: SESSION_PARTICIPANT_STATUS.OFFLINE,
        },
      };
    }

    const onlineAdmins = await this.presenceService.getOnlineAdmins();

    return {
      success: true,
      stats: {
        activeSessionCount: presence?.activeSessionCount ?? 0,
        onlineAdminCount: onlineAdmins.length,
        status: presence.status,
      },
    };
  }
}
