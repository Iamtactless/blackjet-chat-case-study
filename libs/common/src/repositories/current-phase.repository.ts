import { Logger } from '@blackjet/logger';
import { Injectable } from '@nestjs/common';

import { CurrentPhase } from '../entities';
import { DatabaseService } from '../services';

export interface ICurrentPhaseRepository {
  find(): Promise<CurrentPhase | null>;
}

@Injectable()
export class CurrentPhaseRepository implements ICurrentPhaseRepository {
  private readonly logger = new Logger(CurrentPhaseRepository.name);

  constructor(private readonly db: DatabaseService) {}

  async find(): Promise<CurrentPhase | null> {
    const db = this.db.mainDb;

    try {
      const data = await db?.query.currentPhase.findFirst();
      const result = data ? CurrentPhase.fromDb(data) : null;
      return result;
    } catch (error) {
      this.logger.warn('Failed to get current phase', { error });
      throw error;
    }
  }
}
