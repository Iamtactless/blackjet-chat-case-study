import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AdminAvailabilityService } from '~/modules/chat/infrastructure/services/admin-availability.service';
import { AdminAvailabilityResponseDto } from '~/modules/chat/presentation/dtos/admin-availability.dto';

@Injectable()
export class AdminAvailabilityUseCase {
  private readonly logger = new Logger(AdminAvailabilityUseCase.name);

  constructor(
    private readonly adminAvailabilityService: AdminAvailabilityService,
  ) {}

  /**
   * Get the available admins
   */
  async execute(): Promise<AdminAvailabilityResponseDto> {
    this.logger.info('Fetching available admins for chat assignment');

    const availabilityInfo =
      await this.adminAvailabilityService.checkAvailability();
    const isAvailable = availabilityInfo.isAvailable;

    return {
      isAvailable,
      hasOnlineAdmins: availabilityInfo.onlineAdmins.length > 0,
      isWithinWorkingHours: availabilityInfo.isWithinWorkingHours,
      offlineMessage: !isAvailable ? availabilityInfo.offlineMessage : null,
      workingHours: availabilityInfo.workingHours,
    };
  }
}
