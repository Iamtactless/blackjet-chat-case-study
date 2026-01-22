import { MainSchema } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { GstRatesRepository } from '../../repositories/gst-rates.repository';
import { endOfDayAustralia, startOfDayAustralia } from '../../utils/date-time';

@Injectable()
export class GstRatesService {
  private readonly logger = new Logger(GstRatesService.name);
  private cachedRate: MainSchema.GstRates | null = null;
  private cacheExpiresAt: Date | null = null;

  constructor(private readonly gstRatesRepository: GstRatesRepository) {}

  async getActiveGstRate(): Promise<MainSchema.GstRates> {
    try {
      // Check if cache is valid (not expired)
      const now = new Date();
      if (this.cachedRate && this.cacheExpiresAt && now < this.cacheExpiresAt) {
        return this.cachedRate;
      }

      // Try to find the most recent active GST rate
      const existingRate = await this.gstRatesRepository.findMostRecentActive();

      if (existingRate) {
        // Update cache with expiry at end of current Sydney date
        this.cachedRate = existingRate;
        this.cacheExpiresAt = endOfDayAustralia(now);
        return existingRate;
      }

      // No record exists, create a new one with current date at 00:00 Sydney time
      const effectiveDate = startOfDayAustralia(now);
      const defaultRate = '0.1'; // 10% as decimal

      this.logger.info('No existing GST rate found, creating default rate', {
        effectiveDate,
        rate: defaultRate,
      });

      const newRate = await this.gstRatesRepository.create({
        effectiveDate,
        gstRate: defaultRate,
      });

      // Update cache with expiry at end of current Sydney date
      this.cachedRate = newRate;
      this.cacheExpiresAt = endOfDayAustralia(now);

      return newRate;
    } catch (error) {
      this.logger.error('Error getting active GST rate', { error });
      throw error;
    }
  }
}
