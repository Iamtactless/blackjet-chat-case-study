import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { AppVariableRepository } from '../repositories/app-variable.repository';
import { OFFLINE_MESSAGE } from '../../domain/constants/message.constants';
import { WORKING_HOURS_LABEL } from '../../domain/constants/chat.constants';

interface WorkingHoursRange {
  start: number;
  end: number;
}

interface WorkingHoursInfo {
  isWithinWorkingHours: boolean;
  start: string;
  end: string;
  timezone: string;
  currentTime: Date;
}

@Injectable()
export class WorkingHoursService {
  private readonly logger = new Logger(WorkingHoursService.name);
  private readonly timezone = 'Australia/Sydney';
  private readonly DEFAULT_START_HOUR = 13;
  private readonly DEFAULT_END_HOUR = 0;

  constructor(private readonly appVariableRepository: AppVariableRepository) {}

  async checkWorkingHours(): Promise<WorkingHoursInfo> {
    try {
      const sydneyTime = this.getSydneyTime();
      const { start, end } = await this.getWorkingHours();
      const isWithinWorkingHours = this.isTimeInRange(
        sydneyTime.getHours(),
        start,
        end,
      );

      const result: WorkingHoursInfo = {
        isWithinWorkingHours,
        start: this.formatHour(start),
        end: this.formatHour(end),
        timezone: this.timezone,
        currentTime: sydneyTime,
      };

      this.logger.debug('Working hours result', { result });

      return result;
    } catch (error) {
      this.logger.error('Error checking working hours', { error });
      return this.getDefaultWorkingHoursInfo();
    }
  }

  formatHour(hour: number): string {
    return `${hour}:00`;
  }

  getOfflineMessage(isWithinWorkingHours: boolean): string {
    if (isWithinWorkingHours) {
      return OFFLINE_MESSAGE.WITHIN_WORKING_HOURS;
    }
    return OFFLINE_MESSAGE.OUTSIDE_WORKING_HOURS;
  }

  private isTimeInRange(
    currentHour: number,
    startHour: number,
    endHour: number,
  ): boolean {
    if (endHour === 0) {
      return currentHour >= startHour;
    }

    if (startHour < endHour) {
      return currentHour >= startHour && currentHour < endHour;
    }

    return currentHour >= startHour || currentHour < endHour;
  }

  private async getWorkingHours(): Promise<WorkingHoursRange> {
    const [startVar, endVar] = await Promise.all([
      this.appVariableRepository.findByName(
        WORKING_HOURS_LABEL.CUSTOMER_AGENT_WORKING_TIME_START,
      ),
      this.appVariableRepository.findByName(
        WORKING_HOURS_LABEL.CUSTOMER_AGENT_WORKING_TIME_END,
      ),
    ]);

    return {
      start: parseInt(
        startVar?.value || this.DEFAULT_START_HOUR.toString(),
        10,
      ),
      end: parseInt(endVar?.value || this.DEFAULT_END_HOUR.toString(), 10),
    };
  }

  private getSydneyTime(): Date {
    return new Date(
      new Date().toLocaleString('en-US', { timeZone: this.timezone }),
    );
  }

  private getDefaultWorkingHoursInfo(): WorkingHoursInfo {
    return {
      isWithinWorkingHours: true,
      start: this.formatHour(this.DEFAULT_START_HOUR),
      end: this.formatHour(this.DEFAULT_END_HOUR),
      timezone: this.timezone,
      currentTime: new Date(),
    };
  }
}
