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
import {
  GetAvailableAdminRequestDto,
  GetAvailableAdminResponseDto,
} from '~/modules/chat/presentation/dtos/get-available-admin.dto';

@Injectable()
export class GetAvailableAdminUseCase {
  private readonly logger = new Logger(GetAvailableAdminUseCase.name);

  constructor(private readonly presenceService: PresenceService) {}

  /**
   * Get available admins
   */
  async execute(
    payload: GetAvailableAdminRequestDto,
  ): Promise<GetAvailableAdminResponseDto> {
    this.logger.info('Fetching available admins', { payload });

    const now = new Date();
    const onlineAdmins = await this.presenceService.getOnlineAdmins();
    if (onlineAdmins.length === 0) {
      this.logger.warn('No online admins found');
      return {
        success: true,
        availableAdmins: [],
        totalAvailableAdmins: 0,
        totalOnlineAdmins: 0,
        timestamp: now.toISOString(),
      };
    }

    return {
      success: true,
      availableAdmins: onlineAdmins.map((admin) => ({
        id: admin.userId,
        name: admin.name,
        status: admin.status,
        lastSeenAt: admin.lastSeen
          ? new Date(admin.lastSeen).toISOString()
          : null,
        activeSessionCount: admin.activeSessionCount ?? 0,
        isAvailable: admin.status === SESSION_PARTICIPANT_STATUS.ONLINE,
      })),
      totalAvailableAdmins: onlineAdmins.length,
      totalOnlineAdmins: onlineAdmins.length,
      timestamp: now.toISOString(),
    };
  }
}
