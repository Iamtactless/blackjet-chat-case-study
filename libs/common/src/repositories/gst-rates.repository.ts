import { desc, isNull, MainDrizzleTransactionScope, MainSchema } from '@blackjet/database';
import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { DatabaseService } from '../services';

export interface IGstRatesRepository {
  findMostRecentActive(tx?: MainDrizzleTransactionScope): Promise<MainSchema.GstRates | null>;
  create(
    params: { effectiveDate: Date; gstRate: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.GstRates>;
}

@Injectable()
export class GstRatesRepository implements IGstRatesRepository {
  private readonly logger = new Logger(GstRatesRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async findMostRecentActive(
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.GstRates | null> {
    try {
      const db = tx ?? this.db.mainDb!;
      const result = await db.query.gstRates.findFirst({
        where: isNull(MainSchema.gstRates.deletedAt),
        orderBy: [desc(MainSchema.gstRates.effectiveDate)],
      });

      return result ?? null;
    } catch (error) {
      this.logger.error('Error finding most recent active GST rate', { error });
      throw error;
    }
  }

  async create(
    params: { effectiveDate: Date; gstRate: string },
    tx?: MainDrizzleTransactionScope,
  ): Promise<MainSchema.GstRates> {
    try {
      const db = tx ?? this.db.mainDb!;
      const { effectiveDate, gstRate } = params;
      const [result] = await db
        .insert(MainSchema.gstRates)
        .values({ effectiveDate, gstRate })
        .returning();

      return result;
    } catch (error) {
      this.logger.error('Error creating GST rate', { error, params });
      throw error;
    }
  }
}
