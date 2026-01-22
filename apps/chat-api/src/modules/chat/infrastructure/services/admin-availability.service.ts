import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { PresenceService, PresenceStatus } from './presence.service';
import { WorkingHoursService } from './working-hours.service';

export interface AvailabilityInfo {
  isAvailable: boolean;
  isWithinWorkingHours: boolean;
  offlineMessage: string;
  onlineAdmins: PresenceStatus[];
  workingHours?: {
    start: string;
    end: string;
    timezone: string;
  };
}

@Injectable()
export class AdminAvailabilityService {
  private readonly logger = new Logger(AdminAvailabilityService.name);

  constructor(
    private readonly presenceService: PresenceService,
    private readonly workingHoursService: WorkingHoursService,
  ) {}

  async checkAvailability(): Promise<AvailabilityInfo> {
    // Check working hours
    const workingHoursInfo = await this.workingHoursService.checkWorkingHours();

    this.logger.debug('Working hours info', { workingHoursInfo });

    // Check if any admins are online
    const onlineAdmins = await this.presenceService.getOnlineAdmins();
    const isAvailable = onlineAdmins.length > 0;

    this.logger.debug('Online admins', { onlineAdmins });

    // Get offline message
    const offlineMessage = this.workingHoursService.getOfflineMessage(
      workingHoursInfo.isWithinWorkingHours,
    );

    return {
      isAvailable,
      isWithinWorkingHours: workingHoursInfo.isWithinWorkingHours,
      offlineMessage,
      onlineAdmins,
      workingHours: {
        start: workingHoursInfo.start,
        end: workingHoursInfo.end,
        timezone: workingHoursInfo.timezone,
      },
    };
  }
}
